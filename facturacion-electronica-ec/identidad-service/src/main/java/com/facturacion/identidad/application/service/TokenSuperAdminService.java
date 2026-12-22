package com.facturacion.identidad.application.service;

import java.time.Instant;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.application.dto.TokenSuperAdminResponse;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.SuperAdminRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Emite el token del super administrador de la plataforma, el único que puede editar los catálogos del SRI (globales:
 * ninguna empresa puede cambiarlos para las demás). Quién es super admin lo dice la base ({@code usuario_super_admin}):
 * no existe un endpoint para darse ese permiso, se otorga con {@code scripts/super-admin.sh}.
 */
@ApplicationScoped
public class TokenSuperAdminService {

    private static final long SEGUNDOS_POR_MINUTO = 60L;

    private final SuperAdminRepository superAdminRepository;
    private final EmisorTokens emisorTokens;
    private final int duracionMinutos;

    @Inject
    public TokenSuperAdminService(SuperAdminRepository superAdminRepository, EmisorTokens emisorTokens,
            @ConfigProperty(name = "identidad.jwt.web.duracion-minutos") int duracionMinutos) {
        this.superAdminRepository = superAdminRepository;
        this.emisorTokens = emisorTokens;
        this.duracionMinutos = duracionMinutos;
    }

    /** {@code true} si esa cuenta tiene el permiso de super administrador en la base. */
    @WithSession
    public Uni<Boolean> esSuperAdmin(UUID usuarioId) {
        return superAdminRepository.existePorUsuario(usuarioId);
    }

    /** 403 si el usuario no es super administrador. */
    public Uni<Void> exigirSuperAdmin(UUID usuarioId) {
        return esSuperAdmin(usuarioId).onItem().transformToUni(esSuper -> Boolean.TRUE.equals(esSuper)
            ? Uni.createFrom().voidItem()
            : Uni.createFrom().failure(new SinPermisoException(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO)));
    }

    @WithSession
    public Uni<TokenSuperAdminResponse> emitir(UUID usuarioId) {
        return exigirSuperAdmin(usuarioId).map(ninguno -> {
            Instant expiracion = Instant.now().plusSeconds(duracionMinutos * SEGUNDOS_POR_MINUTO);
            TokenSuperAdminResponse respuesta = new TokenSuperAdminResponse();
            respuesta.setToken(emisorTokens.generarTokenSuperAdmin(usuarioId, UUID.randomUUID().toString(), expiracion));
            respuesta.setExpiraEn(expiracion);
            return respuesta;
        });
    }
}
