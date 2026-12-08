package com.facturacion.commons.security;

import java.lang.annotation.Annotation;

import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.ext.Provider;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.TokenInvalidoException;

/**
 * Filtro global (sin {@code @NameBinding} a propósito: todo endpoint requiere una api-key válida, no hay rutas
 * públicas) — exige {@code Authorization: Bearer <api-key>} emitida por identidad-service y la verifica localmente
 * vía {@link JwtVerificador}, sin llamada de red. No intercepta los endpoints de gestión de Quarkus
 * ({@code /q/health}, {@code /q/swagger-ui}, etc.) porque esos no pasan por el filtro JAX-RS.
 * <p>
 * Un endpoint marcado con {@link PermiteSesion} acepta también un token de sesión. Un token ausente o inválido se
 * reporta lanzando {@link TokenInvalidoException}: el {@code ApiExceptionMapper} la convierte en el 401 con su código
 * de catálogo (antes era texto plano armado a mano en cada servicio).
 */
@Provider
@Priority(Priorities.AUTHENTICATION)
public class ApiKeyAuthFilter implements ContainerRequestFilter {

    private static final String PREFIJO = "Bearer ";

    private final JwtVerificador jwtVerificador;
    private final TokenPrincipal tokenPrincipal;

    @Context
    ResourceInfo resourceInfo;

    private final boolean habilitado;

    /**
     * @param habilitado {@code facturacion.filtro-api-key.habilitado} (por defecto {@code true}). identidad-service lo
     *                   apaga: tiene endpoints públicos (registro y login) y su propia autenticación de sesión.
     */
    @Inject
    public ApiKeyAuthFilter(JwtVerificador jwtVerificador, TokenPrincipal tokenPrincipal,
            @ConfigProperty(name = "facturacion.filtro-api-key.habilitado", defaultValue = "true") boolean habilitado) {
        this.jwtVerificador = jwtVerificador;
        this.tokenPrincipal = tokenPrincipal;
        this.habilitado = habilitado;
    }

    @Override
    public void filter(ContainerRequestContext requestContext) {
        if (!habilitado) {
            return;
        }
        boolean soloSuperAdmin = esMetodoAnotado(SoloSuperAdmin.class);
        boolean permiteSesion = esMetodoAnotado(PermiteSesion.class);
        String header = requestContext.getHeaderString(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(PREFIJO)) {
            throw new TokenInvalidoException(permiteSesion
                ? ErrorComun.TOKEN_FALTANTE_API_KEY_O_SESION : ErrorComun.TOKEN_FALTANTE_API_KEY);
        }
        String token = header.substring(PREFIJO.length());
        TokenPrincipal verificado = soloSuperAdmin ? jwtVerificador.verificarSuperAdmin(token)
            : permiteSesion ? jwtVerificador.verificarApiKeyOSesion(token) : jwtVerificador.verificar(token);
        tokenPrincipal.setUsuarioId(verificado.getUsuarioId());
        tokenPrincipal.setRuc(verificado.getRuc());
        tokenPrincipal.setRol(verificado.getRol());
        tokenPrincipal.setEstablecimiento(verificado.getEstablecimiento());
        tokenPrincipal.setPuntoEmision(verificado.getPuntoEmision());
        tokenPrincipal.setSuperAdmin(verificado.isSuperAdmin());
    }

    private boolean esMetodoAnotado(Class<? extends Annotation> anotacion) {
        return resourceInfo != null && resourceInfo.getResourceMethod() != null
            && resourceInfo.getResourceMethod().isAnnotationPresent(anotacion);
    }
}
