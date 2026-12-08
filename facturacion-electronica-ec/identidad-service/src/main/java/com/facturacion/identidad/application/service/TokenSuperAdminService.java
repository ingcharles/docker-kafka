package com.facturacion.identidad.application.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.application.dto.TokenSuperAdminResponse;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Emite el token del super administrador de la plataforma, el único que puede editar los catálogos del SRI (globales:
 * ninguna empresa puede cambiarlos para las demás). Quién es super admin lo define el ambiente
 * ({@code identidad.super-admin.emails}), no la base de datos ni la API: no existe un endpoint para darse ese permiso.
 */
@ApplicationScoped
public class TokenSuperAdminService {

    private static final String SEPARADOR_CORREOS = ",";
    private static final long SEGUNDOS_POR_MINUTO = 60L;

    private final UsuarioRepository usuarioRepository;
    private final EmisorTokens emisorTokens;
    private final Set<String> correosSuperAdmin;
    private final int duracionMinutos;

    @Inject
    public TokenSuperAdminService(UsuarioRepository usuarioRepository, EmisorTokens emisorTokens,
            @ConfigProperty(name = "identidad.super-admin.emails") Optional<String> correos,
            @ConfigProperty(name = "identidad.jwt.web.duracion-minutos") int duracionMinutos) {
        this.usuarioRepository = usuarioRepository;
        this.emisorTokens = emisorTokens;
        this.correosSuperAdmin = correos.map(texto -> Arrays.stream(texto.split(SEPARADOR_CORREOS))
                .map(correo -> correo.trim().toLowerCase(Locale.ROOT)).filter(correo -> !correo.isEmpty())
                .collect(Collectors.toUnmodifiableSet()))
            .orElse(Set.of());
        this.duracionMinutos = duracionMinutos;
    }

    /** {@code true} si el correo de esa persona está en la lista de super administradores del ambiente. */
    @WithSession
    public Uni<Boolean> esSuperAdmin(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId)
            .map(usuario -> usuario != null && correosSuperAdmin.contains(UsuarioService.normalizarEmail(usuario.getEmail())));
    }

    /** 403 si la persona no es super administrador. */
    public Uni<Void> exigirSuperAdmin(UUID usuarioId) {
        return esSuperAdmin(usuarioId).onItem().transformToUni(esSuper -> Boolean.TRUE.equals(esSuper)
            ? Uni.createFrom().voidItem()
            : Uni.createFrom().failure(new SinPermisoException(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO)));
    }

    @WithSession
    public Uni<TokenSuperAdminResponse> emitir(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.USUARIO_NO_ENCONTRADO, usuarioId))
            .map(usuario -> {
                if (!correosSuperAdmin.contains(UsuarioService.normalizarEmail(usuario.getEmail()))) {
                    throw new SinPermisoException(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO);
                }
                Instant expiracion = Instant.now().plusSeconds(duracionMinutos * SEGUNDOS_POR_MINUTO);
                TokenSuperAdminResponse respuesta = new TokenSuperAdminResponse();
                respuesta.setToken(emisorTokens.generarTokenSuperAdmin(usuarioId, UUID.randomUUID().toString(), expiracion));
                respuesta.setExpiraEn(expiracion);
                return respuesta;
            });
    }
}
