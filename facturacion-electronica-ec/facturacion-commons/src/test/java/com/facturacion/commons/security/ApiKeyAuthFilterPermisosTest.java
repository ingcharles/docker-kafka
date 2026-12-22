package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import jakarta.ws.rs.HttpMethod;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.HttpHeaders;

import org.junit.jupiter.api.Test;

import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.SinPermisoException;

/**
 * El token web trae los permisos del usuario y el filtro exige {@code <modulo>:write} al escribir en un recurso con
 * {@link PermisoDeModulo}. Una api-key (sin permisos) sigue igual: así la emisión por integraciones no cambia.
 */
class ApiKeyAuthFilterPermisosTest {

    private static final KeyPair PAR = crearPar();

    @PermisoDeModulo("inventario")
    static class RecursoInventario {
        public void crear() {
        }

        @PermisoDeModulo("consulta-comprobantes")
        public void reintentar() {
        }
    }

    static class RecursoReportes {
        @PermisoDeLectura("reportes-ventas")
        public void consultar() {
        }
    }

    static class RecursoSinModulo {
        public void crear() {
        }
    }

    private static KeyPair crearPar() {
        try {
            return KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        } catch (Exception excepcion) {
            throw new IllegalStateException(excepcion);
        }
    }

    private static JwtBuilder armarApiKey() {
        return Jwts.builder().issuer(JwtVerificador.EMISOR).id(UUID.randomUUID().toString())
            .subject(UUID.randomUUID().toString()).claim("tipo", "api_key").claim("ruc", "1722039953001")
            .claim("rol", "OPERADOR").expiration(Date.from(Instant.now().plusSeconds(60)));
    }

    private static String firmar(JwtBuilder builder) {
        return builder.signWith(PAR.getPrivate()).compact();
    }

    private static ContainerRequestContext armarPeticion(String metodoHttp, String token) {
        return (ContainerRequestContext) Proxy.newProxyInstance(ApiKeyAuthFilterPermisosTest.class.getClassLoader(),
            new Class<?>[] {ContainerRequestContext.class}, (proxy, metodo, argumentos) -> switch (metodo.getName()) {
                case "getHeaderString" -> HttpHeaders.AUTHORIZATION.equals(argumentos[0]) ? "Bearer " + token : null;
                case "getMethod" -> metodoHttp;
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
    }

    private static ResourceInfo armarRecurso(Class<?> clase, String nombreMetodo) throws Exception {
        Method metodoRecurso = clase.getMethod(nombreMetodo);
        return (ResourceInfo) Proxy.newProxyInstance(ApiKeyAuthFilterPermisosTest.class.getClassLoader(),
            new Class<?>[] {ResourceInfo.class}, (proxy, metodo, argumentos) -> switch (metodo.getName()) {
                case "getResourceMethod" -> metodoRecurso;
                case "getResourceClass" -> clase;
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
    }

    private static ApiKeyAuthFilter crearFiltro(Class<?> clase, String nombreMetodo) throws Exception {
        String publica = Base64.getEncoder().encodeToString(PAR.getPublic().getEncoded());
        ApiKeyAuthFilter filtro = new ApiKeyAuthFilter(new JwtVerificador(publica, new RevocacionApiKeys()),
            new TokenPrincipal(), true);
        filtro.resourceInfo = armarRecurso(clase, nombreMetodo);
        return filtro;
    }

    @Test
    void testDeberiaDejarEscribirAUnaApiKeySinPermisosComoHastaAhora() throws Exception {
        ApiKeyAuthFilter filtro = crearFiltro(RecursoInventario.class, "crear");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.POST, firmar(armarApiKey()))));
    }

    @Test
    void testDeberiaDejarEscribirAlTokenWebQueTieneElPermisoDelModulo() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of("inventario:write")));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoInventario.class, "crear");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.POST, token)));
    }

    @Test
    void testDeberiaNegarLaEscrituraAlTokenWebSinElPermisoDelModulo() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of("inventario:read")));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoInventario.class, "crear");

        SinPermisoException excepcion = assertThrows(SinPermisoException.class,
            () -> filtro.filter(armarPeticion(HttpMethod.DELETE, token)));
        assertEquals(ErrorComun.TOKEN_SIN_PERMISO_DEL_MODULO, excepcion.getError());
    }

    @Test
    void testDeberiaNoRestringirLasLecturasAunqueElTokenWebNoTengaElPermiso() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of()));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoInventario.class, "crear");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.GET, token)));
    }

    @Test
    void testDeberiaExigirElPermisoDeLecturaDelReporteAlTokenWeb() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of("reportes-inventario:read")));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoReportes.class, "consultar");

        SinPermisoException excepcion = assertThrows(SinPermisoException.class,
            () -> filtro.filter(armarPeticion(HttpMethod.GET, token)));
        assertEquals(ErrorComun.TOKEN_SIN_PERMISO_DEL_MODULO, excepcion.getError());
    }

    @Test
    void testDeberiaDejarConsultarElReporteAlTokenWebConSuPermisoDeLectura() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of("reportes-ventas:read")));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoReportes.class, "consultar");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.GET, token)));
    }

    @Test
    void testDeberiaDejarConsultarElReporteAUnaApiKeySinPermisos() throws Exception {
        ApiKeyAuthFilter filtro = crearFiltro(RecursoReportes.class, "consultar");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.GET, firmar(armarApiKey()))));
    }

    @Test
    void testDeberiaUsarElModuloDelMetodoAntesQueElDeLaClase() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of("inventario:write")));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoInventario.class, "reintentar");

        assertThrows(SinPermisoException.class, () -> filtro.filter(armarPeticion(HttpMethod.POST, token)));
    }

    @Test
    void testDeberiaNoExigirPermisoEnUnRecursoSinModulo() throws Exception {
        String token = firmar(armarApiKey().claim("perms", List.of()));
        ApiKeyAuthFilter filtro = crearFiltro(RecursoSinModulo.class, "crear");

        assertDoesNotThrow(() -> filtro.filter(armarPeticion(HttpMethod.PUT, token)));
    }
}
