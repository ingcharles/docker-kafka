package com.facturacion.commons.security;

import java.lang.annotation.Annotation;
import java.util.Set;

import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.ws.rs.HttpMethod;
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
    private static final Set<String> METODOS_DE_ESCRITURA =
        Set.of(HttpMethod.POST, HttpMethod.PUT, HttpMethod.PATCH, HttpMethod.DELETE);
    private static final String SEPARADOR_PERMISO = ":";
    private static final String ACCION_ESCRITURA = "write";
    private static final String ACCION_LECTURA = "read";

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
        boolean permiteSuperAdmin = esMetodoAnotado(PermiteSuperAdmin.class);
        String header = requestContext.getHeaderString(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(PREFIJO)) {
            throw new TokenInvalidoException(permiteSuperAdmin ? ErrorComun.TOKEN_FALTANTE_API_KEY_O_SUPER_ADMIN
                : permiteSesion ? ErrorComun.TOKEN_FALTANTE_API_KEY_O_SESION : ErrorComun.TOKEN_FALTANTE_API_KEY);
        }
        String token = header.substring(PREFIJO.length());
        TokenPrincipal verificado = soloSuperAdmin ? jwtVerificador.verificarSuperAdmin(token)
            : permiteSuperAdmin ? jwtVerificador.verificarApiKeyOSuperAdmin(token)
            : permiteSesion ? jwtVerificador.verificarApiKeyOSesion(token) : jwtVerificador.verificar(token);
        tokenPrincipal.setUsuarioId(verificado.getUsuarioId());
        tokenPrincipal.setRuc(verificado.getRuc());
        tokenPrincipal.setRol(verificado.getRol());
        tokenPrincipal.setEstablecimiento(verificado.getEstablecimiento());
        tokenPrincipal.setPuntoEmision(verificado.getPuntoEmision());
        tokenPrincipal.setSuperAdmin(verificado.isSuperAdmin());
        tokenPrincipal.setPermisos(verificado.getPermisos());
        exigirPermisoDeEscritura(requestContext.getMethod());
        exigirPermisoDeLectura(requestContext.getMethod());
    }

    /**
     * Las lecturas no se restringen por permiso (la emisión consulta empresa, ítems, clientes y catálogos de otros
     * módulos); escribir en un recurso con {@link PermisoDeModulo} exige {@code <modulo>:write} si el token trae permisos.
     */
    private void exigirPermisoDeEscritura(String metodoHttp) {
        if (!METODOS_DE_ESCRITURA.contains(metodoHttp)) {
            return;
        }
        PermisoDeModulo modulo = obtenerModulo();
        if (modulo != null) {
            tokenPrincipal.exigirPermiso(modulo.value() + SEPARADOR_PERMISO + ACCION_ESCRITURA);
        }
    }

    /** Una consulta con {@link PermisoDeLectura} exige {@code <modulo>:read} si el token trae permisos. */
    private void exigirPermisoDeLectura(String metodoHttp) {
        if (METODOS_DE_ESCRITURA.contains(metodoHttp) || resourceInfo == null || resourceInfo.getResourceMethod() == null) {
            return;
        }
        PermisoDeLectura lectura = resourceInfo.getResourceMethod().getAnnotation(PermisoDeLectura.class);
        if (lectura != null) {
            tokenPrincipal.exigirPermiso(lectura.value() + SEPARADOR_PERMISO + ACCION_LECTURA);
        }
    }

    /** La del método si la tiene; si no, la de la clase del recurso. */
    private PermisoDeModulo obtenerModulo() {
        if (resourceInfo == null || resourceInfo.getResourceMethod() == null) {
            return null;
        }
        PermisoDeModulo delMetodo = resourceInfo.getResourceMethod().getAnnotation(PermisoDeModulo.class);
        if (delMetodo != null) {
            return delMetodo;
        }
        Class<?> clase = resourceInfo.getResourceClass();
        return clase == null ? null : clase.getAnnotation(PermisoDeModulo.class);
    }

    private boolean esMetodoAnotado(Class<? extends Annotation> anotacion) {
        return resourceInfo != null && resourceInfo.getResourceMethod() != null
            && resourceInfo.getResourceMethod().isAnnotationPresent(anotacion);
    }
}
