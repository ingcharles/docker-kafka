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
import com.facturacion.identidad.domain.repository.RolPlataformaRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Emite el token del super administrador de la plataforma, el único que puede editar los catálogos del SRI (globales:
 * ninguna empresa puede cambiarlos para las demás). Quién es super admin lo dice la base ({@code usuario_rol_plataforma} con el rol SUPER_ADMIN):
 * no existe un endpoint para darse ese permiso, se otorga con {@code scripts/rol-plataforma.sh}.
 */
@ApplicationScoped
public class TokenSuperAdminService {

    private static final long SEGUNDOS_POR_MINUTO = 60L;

    /** Rol de plataforma de quien la administra: el único que recibe este token. */
    public static final String ROL_SUPER_ADMIN = "SUPER_ADMIN";

    private final RolPlataformaRepository rolPlataformaRepository;
    private final EmisorTokens emisorTokens;
    private final int duracionMinutos;

    @Inject
    public TokenSuperAdminService(RolPlataformaRepository rolPlataformaRepository, EmisorTokens emisorTokens,
            @ConfigProperty(name = "identidad.jwt.web.duracion-minutos") int duracionMinutos) {
        this.rolPlataformaRepository = rolPlataformaRepository;
        this.emisorTokens = emisorTokens;
        this.duracionMinutos = duracionMinutos;
    }

    /** {@code true} si esa cuenta tiene el permiso de super administrador en la base. */
    @WithSession
    public Uni<Boolean> esSuperAdmin(UUID usuarioId) {
        return rolPlataformaRepository.listarRoles(usuarioId).map(roles -> roles.contains(ROL_SUPER_ADMIN));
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
