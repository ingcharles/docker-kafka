package com.facturacion.identidad.application.service;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.application.dto.EmitirTokenWebRequest;
import com.facturacion.identidad.application.dto.TokenWebResponse;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.valueobject.PermisosEfectivos;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.shared.exception.SinAsociacionException;

/**
 * Emite el token que usa el navegador para operar una empresa. Es un JWT con los mismos claims de una api-key
 * ({@code ruc}, {@code rol}, {@code establecimiento}, {@code puntoEmision}, {@code jti}), así que los demás servicios
 * lo verifican igual, pero dura minutos, no se guarda ni se lista y se renueva con la sesión: cada renovación vuelve a
 * leer la asociación del usuario, por lo que quien pierde el acceso o cambia de rol lo refleja al vencer el token.
 * El alcance (establecimiento y punto de emisión) nunca puede ser más amplio que el del miembro. Además lleva los
 * permisos efectivos (los de su rol y los de su cuenta, más y menos sus excepciones, igual que el menú): cada servicio
 * exige con ellos el permiso del módulo al escribir. Las api-keys no los llevan y siguen con las reglas de su rol.
 */
@ApplicationScoped
public class TokenWebService {

    private static final long SEGUNDOS_POR_MINUTO = 60L;

    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final ValidadorDeAlcance validadorDeAlcance;
    private final EmisorTokens emisorTokens;
    private final AccesoRepository accesoRepository;
    private final int duracionMinutos;

    @Inject
    public TokenWebService(UsuarioEmpresaRolRepository empresaRolRepository, ValidadorDeAlcance validadorDeAlcance,
            EmisorTokens emisorTokens, AccesoRepository accesoRepository,
            @ConfigProperty(name = "identidad.jwt.web.duracion-minutos") int duracionMinutos) {
        this.empresaRolRepository = empresaRolRepository;
        this.validadorDeAlcance = validadorDeAlcance;
        this.emisorTokens = emisorTokens;
        this.accesoRepository = accesoRepository;
        this.duracionMinutos = duracionMinutos;
    }

    @WithSession
    public Uni<TokenWebResponse> emitir(UUID usuarioId, String ruc, EmitirTokenWebRequest request) {
        return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
            .onItem().ifNull().failWith(() -> new SinAsociacionException(ruc))
            .onItem().transformToUni(asociacion -> {
                String establecimiento = validadorDeAlcance.resolverCodigo(asociacion.getEstablecimiento(),
                    request == null ? null : request.getEstablecimiento(), asociacion);
                String puntoEmision = validadorDeAlcance.resolverCodigo(asociacion.getPuntoEmision(),
                    request == null ? null : request.getPuntoEmision(), asociacion);
                return validadorDeAlcance.validar(ruc, establecimiento, puntoEmision)
                    .chain(ignorado -> calcularPermisos(asociacion))
                    .map(permisos -> armarRespuesta(usuarioId, ruc, asociacion, establecimiento, puntoEmision, permisos));
            });
    }

    private Uni<Set<String>> calcularPermisos(UsuarioEmpresaRol asociacion) {
        // Una sesión reactiva no admite consultas en paralelo: una tras otra.
        return accesoRepository.listarPermisosDeRoles(List.of(MenuService.ROL_BASE, asociacion.getRol().name()))
            .chain(deLosRoles -> accesoRepository.listarExcepcionesDeMiembro(asociacion.getId())
                .map(deLaPersona -> PermisosEfectivos.calcular(deLosRoles, deLaPersona)));
    }

    private TokenWebResponse armarRespuesta(UUID usuarioId, String ruc, UsuarioEmpresaRol asociacion,
            String establecimiento, String puntoEmision, Set<String> permisos) {
        Instant expiracion = Instant.now().plusSeconds(duracionMinutos * SEGUNDOS_POR_MINUTO);
        String token = emisorTokens.generarTokenWeb(usuarioId, ruc, asociacion.getRol(), establecimiento, puntoEmision,
            permisos, UUID.randomUUID().toString(), expiracion);
        TokenWebResponse respuesta = new TokenWebResponse();
        respuesta.setToken(token);
        respuesta.setExpiraEn(expiracion);
        respuesta.setRuc(ruc);
        respuesta.setRol(asociacion.getRol().name());
        respuesta.setEstablecimiento(establecimiento);
        respuesta.setPuntoEmision(puntoEmision);
        return respuesta;
    }
}
