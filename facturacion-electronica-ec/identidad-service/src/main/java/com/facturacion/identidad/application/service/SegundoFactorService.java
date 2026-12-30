package com.facturacion.identidad.application.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.OptionalLong;
import java.util.UUID;
import java.util.stream.Stream;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.identidad.domain.model.entity.SegundoFactor;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.model.valueobject.AltaSegundoFactor;
import com.facturacion.identidad.domain.model.valueobject.DesafioSegundoFactor;
import com.facturacion.identidad.domain.model.valueobject.SesionSegundoFactor;
import com.facturacion.identidad.domain.port.CifradoDeSecretos;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.port.GeneradorDeQr;
import com.facturacion.identidad.domain.repository.SegundoFactorRepository;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.domain.service.CodigoTotp;
import com.facturacion.identidad.domain.service.TokenOpaco;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Segundo paso del inicio de sesión. La contraseña correcta no abre sesión sino un desafío de un solo uso; con él se
 * configura la aplicación de autenticación (la primera vez) y se cambia por la sesión escribiendo su código o un
 * código de recuperación.
 */
@ApplicationScoped
public class SegundoFactorService {

    private final SegundoFactorRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final EmisorTokens emisorTokens;
    private final CifradoDeSecretos cifrado;
    private final GeneradorDeQr generadorDeQr;
    private final LimitadorDeUso limitador;
    private final ConfiguracionSegundoFactor configuracion;

    @Inject
    public SegundoFactorService(SegundoFactorRepository repository, UsuarioRepository usuarioRepository,
            EmisorTokens emisorTokens, CifradoDeSecretos cifrado, GeneradorDeQr generadorDeQr, LimitadorDeUso limitador,
            ConfiguracionSegundoFactor configuracion) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.emisorTokens = emisorTokens;
        this.cifrado = cifrado;
        this.generadorDeQr = generadorDeQr;
        this.limitador = limitador;
        this.configuracion = configuracion;
    }

    /**
     * Si la cuenta necesita el segundo paso deja un desafío y lo devuelve. Lo necesita quien ya lo configuró o tiene un
     * rol que lo exige. Se llama dentro de la transacción del inicio de sesión.
     */
    Uni<Optional<DesafioSegundoFactor>> exigir(Usuario usuario) {
        if (!configuracion.habilitado()) {
            return Uni.createFrom().item(Optional.empty());
        }
        return repository.findByUsuarioId(usuario.getId()).chain(actual -> {
            boolean activo = actual != null && actual.isActivo();
            Uni<Boolean> necesario = activo ? Uni.createFrom().item(true) : repository.exigidoPorSusRoles(usuario.getId());
            return necesario.chain(exigido -> Boolean.TRUE.equals(exigido)
                ? crearDesafio(usuario.getId(), actual).map(desafio -> Optional.of(new DesafioSegundoFactor(desafio, !activo)))
                : Uni.createFrom().item(Optional.<DesafioSegundoFactor>empty()));
        });
    }

    /** El secreto para la aplicación de autenticación; repetirlo con el mismo desafío devuelve el mismo. */
    @WithTransaction
    public Uni<AltaSegundoFactor> prepararAlta(String desafio) {
        return buscarPorDesafio(desafio).chain(factor -> {
            if (factor.isActivo()) {
                return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_DESAFIO_INVALIDO));
            }
            byte[] secreto = factor.getSecretoCifrado() == null ? CodigoTotp.generarSecreto()
                : cifrado.descifrar(factor.getSecretoCifrado());
            factor.setSecretoCifrado(cifrado.cifrar(secreto));
            factor.setActualizadoEn(Instant.now());
            return repository.guardar(factor)
                .chain(() -> usuarioRepository.findById(factor.getUsuarioId()))
                .map(usuario -> {
                    String uri = CodigoTotp.armarUri(configuracion.emisor(), usuario.getEmail(), secreto);
                    return new AltaSegundoFactor(CodigoTotp.convertirABase32(secreto), uri, generadorDeQr.generar(uri));
                });
        });
    }

    /**
     * Cambia el desafío y el código por la sesión. El intento se cuenta en su propia transacción antes de comprobar: un
     * código equivocado no deshace la cuenta.
     */
    public Uni<SesionSegundoFactor> verificar(String desafio, String codigo) {
        return obtenerUsuarioDelDesafio(desafio).chain(usuarioId -> limitador
            .exigir(OperacionLimitada.LOGIN_SEGUNDO_FACTOR, usuarioId, null)
            .chain(() -> confirmar(desafio, codigo))
            .call(() -> limitador.reiniciar(OperacionLimitada.LOGIN_SEGUNDO_FACTOR, usuarioId, null)));
    }

    @WithSession
    Uni<UUID> obtenerUsuarioDelDesafio(String desafio) {
        return buscarPorDesafio(desafio).map(SegundoFactor::getUsuarioId);
    }

    @WithTransaction
    Uni<SesionSegundoFactor> confirmar(String desafio, String codigo) {
        return buscarPorDesafio(desafio).chain(factor -> {
            if (factor.getSecretoCifrado() == null) {
                return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_DESAFIO_INVALIDO));
            }
            Instant ahora = Instant.now();
            OptionalLong paso = CodigoTotp.buscarPaso(cifrado.descifrar(factor.getSecretoCifrado()),
                CodigoTotp.normalizar(codigo), ahora, configuracion.tolerancia(), factor.getUltimoPaso());
            if (paso.isPresent()) {
                return abrirSesion(factor, paso.getAsLong(), ahora);
            }
            if (!factor.isActivo()) {
                return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_CODIGO_INCORRECTO));
            }
            String huella = TokenOpaco.calcularHuella(CodigoTotp.normalizar(codigo));
            return repository.consumirCodigo(factor.getUsuarioId(), huella, ahora).chain(usados -> usados == 1
                ? abrirSesion(factor, factor.getUltimoPaso(), ahora)
                : Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_CODIGO_INCORRECTO)));
        });
    }

    private Uni<SesionSegundoFactor> abrirSesion(SegundoFactor factor, Long ultimoPaso, Instant ahora) {
        boolean esAlta = !factor.isActivo();
        return repository.cerrarDesafio(factor.getId(), factor.getDesafioHuella(), ultimoPaso, ahora).chain(cerrados -> {
            if (cerrados != 1) {
                return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_DESAFIO_INVALIDO));
            }
            List<String> codigos = esAlta ? generarCodigos() : null;
            Uni<Void> guardarCodigos = esAlta ? repository.reemplazarCodigos(factor.getUsuarioId(),
                    codigos.stream().map(codigo -> TokenOpaco.calcularHuella(CodigoTotp.normalizar(codigo))).toList(), ahora)
                : Uni.createFrom().voidItem();
            return guardarCodigos
                .chain(() -> usuarioRepository.findById(factor.getUsuarioId()))
                .map(usuario -> new SesionSegundoFactor(emisorTokens.generarTokenSesion(usuario.getId(), usuario.getEmail(),
                    usuario.isDebeCambiarContrasena()), codigos));
        });
    }

    private List<String> generarCodigos() {
        return Stream.generate(CodigoTotp::generarCodigoDeRecuperacion).limit(configuracion.codigosRecuperacion()).toList();
    }

    private Uni<String> crearDesafio(UUID usuarioId, SegundoFactor actual) {
        Instant ahora = Instant.now();
        SegundoFactor factor = actual;
        if (factor == null) {
            factor = new SegundoFactor();
            factor.setId(UuidV7.generar());
            factor.setUsuarioId(usuarioId);
            factor.setCreadoEn(ahora);
        }
        // Un secreto que no se llegó a confirmar no pasa al siguiente inicio de sesión: quien lo vio no se queda con él.
        if (!factor.isActivo()) {
            factor.setSecretoCifrado(null);
        }
        String desafio = TokenOpaco.generar();
        factor.setDesafioHuella(TokenOpaco.calcularHuella(desafio));
        factor.setDesafioVenceEn(ahora.plus(configuracion.vigenciaDesafio()));
        factor.setActualizadoEn(ahora);
        return repository.guardar(factor).replaceWith(desafio);
    }

    private Uni<SegundoFactor> buscarPorDesafio(String desafio) {
        return repository.findByDesafio(TokenOpaco.calcularHuella(desafio), Instant.now())
            .onItem().ifNull().failWith(() -> new ErrorNegocioException(IdentidadError.SEGUNDO_FACTOR_DESAFIO_INVALIDO));
    }
}
