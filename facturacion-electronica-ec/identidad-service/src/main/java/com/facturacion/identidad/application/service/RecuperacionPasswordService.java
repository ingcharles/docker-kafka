package com.facturacion.identidad.application.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.identidad.application.dto.RestablecerPasswordRequest;
import com.facturacion.identidad.domain.model.entity.RecuperacionPassword;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.port.HashDeContrasena;
import com.facturacion.identidad.domain.port.RecuperacionPasswordPublicador;
import com.facturacion.identidad.domain.repository.RecuperacionPasswordRepository;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.domain.service.PoliticaContrasena;
import com.facturacion.identidad.shared.error.CodigoLog;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * "Olvidé mi contraseña". Pedirlo nunca revela si el correo tiene cuenta: responde igual y, solo si la tiene y está
 * activa, crea un token de un solo uso y pide a notificacion-service que lo envíe por correo. Del token solo se guarda su
 * hash (SHA-256). Un token nuevo invalida los anteriores; usarlo cambia la contraseña e invalida cualquier otro pendiente.
 * Dos solicitudes seguidas de la misma cuenta se ignoran dentro del intervalo mínimo (además del límite por hora).
 */
@ApplicationScoped
public class RecuperacionPasswordService {

    private static final Logger LOG = Logger.getLogger(RecuperacionPasswordService.class);
    private static final int BYTES_DEL_TOKEN = 32;
    private static final String ALGORITMO_HASH = "SHA-256";
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final RecuperacionPasswordRepository recuperacionRepository;
    private final HashDeContrasena hashDeContrasena;
    private final RecuperacionPasswordPublicador publicador;
    private final Duration vigencia;
    private final Duration intervaloMinimo;
    private final Duration vigenciaInvitacion;

    @Inject
    public RecuperacionPasswordService(UsuarioRepository usuarioRepository,
            RecuperacionPasswordRepository recuperacionRepository, HashDeContrasena hashDeContrasena,
            RecuperacionPasswordPublicador publicador,
            @ConfigProperty(name = "identidad.recuperacion.vigencia") Duration vigencia,
            @ConfigProperty(name = "identidad.recuperacion.intervalo-minimo") Duration intervaloMinimo,
            @ConfigProperty(name = "identidad.invitacion.vigencia") Duration vigenciaInvitacion) {
        this.usuarioRepository = usuarioRepository;
        this.recuperacionRepository = recuperacionRepository;
        this.hashDeContrasena = hashDeContrasena;
        this.publicador = publicador;
        this.vigencia = vigencia;
        this.intervaloMinimo = intervaloMinimo;
        this.vigenciaInvitacion = vigenciaInvitacion;
    }

    @WithTransaction
    public Uni<Void> solicitar(String email) {
        return usuarioRepository.findByEmail(UsuarioService.normalizarEmail(email))
            .onItem().transformToUni(usuario -> usuario == null || !usuario.isActivo()
                ? Uni.createFrom().voidItem()
                : crearYEnviar(usuario));
    }

    /**
     * Enlace para que una cuenta recién creada por un ADMIN defina su contraseña. Vive más que el de recuperación y se
     * publica dentro de la transacción de quien llama. Si no se puede publicar, la persona puede pedir otro con
     * «olvidé mi contraseña».
     */
    public Uni<Void> invitar(Usuario usuario, String empresa) {
        return emitirEnlace(usuario, empresa, vigenciaInvitacion, Instant.now());
    }

    private Uni<Void> crearYEnviar(Usuario usuario) {
        Instant ahora = Instant.now();
        return recuperacionRepository.findUltimaCreacion(usuario.getId()).onItem().transformToUni(ultima -> {
            if (ultima != null && ultima.plus(intervaloMinimo).isAfter(ahora)) {
                return Uni.createFrom().voidItem();
            }
            return emitirEnlace(usuario, null, vigencia, ahora);
        });
    }

    private Uni<Void> emitirEnlace(Usuario usuario, String empresa, Duration duracion, Instant ahora) {
            String token = generarToken();
            RecuperacionPassword recuperacion = new RecuperacionPassword(UUID.randomUUID(), usuario.getId(),
                calcularHash(token), ahora, ahora.plus(duracion), null);
            return recuperacionRepository.invalidarVigentes(usuario.getId(), ahora)
                .chain(() -> recuperacionRepository.persist(recuperacion))
                .chain(() -> publicador.publicar(new MensajeRecuperacionPassword(UUID.randomUUID().toString(),
                    usuario.getEmail(), usuario.getNombres(), token, (int) duracion.toMinutes(), empresa)))
                .onFailure().recoverWithUni(causa -> {
                    LogCodificado.error(LOG, causa, CodigoLog.RECUPERACION_NO_PUBLICADA, "usuarioId=" + usuario.getId());
                    return Uni.createFrom().voidItem();
                });
    }

    @WithTransaction
    public Uni<Void> restablecer(RestablecerPasswordRequest request) {
        Instant ahora = Instant.now();
        return recuperacionRepository.findByTokenHash(calcularHash(request.token().trim()))
            .onItem().transformToUni(recuperacion -> {
                if (recuperacion == null || !recuperacion.estaVigente(ahora)) {
                    return Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.RECUPERACION_TOKEN_INVALIDO));
                }
                // El uso es único aunque lleguen dos peticiones a la vez: gana la que logra marcarlo.
                return recuperacionRepository.marcarUsada(recuperacion.getId(), ahora).onItem().transformToUni(filas -> {
                    if (filas == 0) {
                        return Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.RECUPERACION_TOKEN_INVALIDO));
                    }
                    return cambiarPassword(recuperacion.getUsuarioId(), request.passwordNueva(), ahora);
                });
            });
    }

    private Uni<Void> cambiarPassword(UUID usuarioId, String passwordNueva, Instant ahora) {
        return usuarioRepository.findById(usuarioId)
            .onItem().transformToUni(usuario -> {
                if (usuario == null || !usuario.isActivo()) {
                    return Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.RECUPERACION_TOKEN_INVALIDO));
                }
                if (usuario.getEmail().equalsIgnoreCase(passwordNueva.trim())) {
                    return Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.CONTRASENA_IGUAL_AL_CORREO));
                }
                if (PoliticaContrasena.esComun(passwordNueva)) {
                    return Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.CONTRASENA_COMUN));
                }
                return hashDeContrasena.generar(passwordNueva).onItem().transformToUni(nuevoHash -> {
                    usuario.setPasswordHash(nuevoHash);
                    usuario.setDebeCambiarContrasena(false);
                    usuario.setActualizadoEn(ahora);
                    return usuarioRepository.update(usuario)
                        .chain(() -> recuperacionRepository.invalidarVigentes(usuarioId, ahora))
                        .replaceWithVoid();
                });
            });
    }

    static String generarToken() {
        byte[] bytes = new byte[BYTES_DEL_TOKEN];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String calcularHash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance(ALGORITMO_HASH).digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException excepcion) {
            throw new IllegalStateException("La JVM no ofrece " + ALGORITMO_HASH, excepcion);
        }
    }
}
