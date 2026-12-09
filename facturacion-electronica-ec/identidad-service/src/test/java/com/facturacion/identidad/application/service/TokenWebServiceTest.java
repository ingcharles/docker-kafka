package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletionException;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.application.dto.EmitirTokenWebRequest;
import com.facturacion.identidad.application.dto.TokenWebResponse;
import com.facturacion.identidad.domain.model.entity.EstablecimientoLocal;
import com.facturacion.identidad.domain.model.entity.PuntoEmisionLocal;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.EstablecimientoLocalRepository;
import com.facturacion.identidad.domain.repository.PuntoEmisionLocalRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.shared.error.IdentidadError;
import com.facturacion.identidad.shared.exception.SinAsociacionException;

/** El token web hereda rol y alcance del miembro, dura pocos minutos y nunca puede ampliar el alcance. */
class TokenWebServiceTest {

    private static final String RUC = "1722039953001";
    private static final String CODIGO_001 = "001";
    private static final String CODIGO_002 = "002";
    private static final int MINUTOS = 30;

    private final UUID usuario = UUID.randomUUID();
    private final String[] emitido = new String[3];
    private Rol rolEmitido;
    private Instant vencimientoEmitido;
    private Set<String> permisosEmitidos;
    private Set<String> permisosDeRoles = Set.of();
    private Map<String, EfectoPermiso> excepciones = Map.of();
    private UsuarioEmpresaRol asociacion;

    private TokenWebService crearServicio() {
        UsuarioEmpresaRolRepository asociaciones = (UsuarioEmpresaRolRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] { UsuarioEmpresaRolRepository.class },
            (proxy, metodo, args) -> Uni.createFrom().item(asociacion));
        EstablecimientoLocalRepository establecimientos = (EstablecimientoLocalRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] { EstablecimientoLocalRepository.class },
            (proxy, metodo, args) -> {
                EstablecimientoLocal local = new EstablecimientoLocal();
                local.setActivo(!CODIGO_002.equals(args[1]));
                return Uni.createFrom().item(CODIGO_002.equals(args[1]) ? null : local);
            });
        PuntoEmisionLocalRepository puntos = (PuntoEmisionLocalRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] { PuntoEmisionLocalRepository.class },
            (proxy, metodo, args) -> {
                PuntoEmisionLocal local = new PuntoEmisionLocal();
                local.setActivo(true);
                return Uni.createFrom().item(local);
            });
        EmisorTokens emisor = new EmisorTokens() {
            @Override
            public String generarTokenSesion(UUID usuarioId, String email) {
                return null;
            }

            @Override
            public String generarTokenSuperAdmin(UUID usuarioId, String jti, Instant expiracion) {
                return null;
            }

            @Override
            public String generarApiKey(UUID usuarioId, String ruc, Rol rol, String establecimiento,
                    String puntoEmision, String jti, Instant expiracion) {
                return null;
            }

            @Override
            public String generarTokenWeb(UUID usuarioId, String ruc, Rol rol, String establecimiento,
                    String puntoEmision, Set<String> permisos, String jti, Instant expiracion) {
                emitido[0] = ruc;
                emitido[1] = establecimiento;
                emitido[2] = puntoEmision;
                rolEmitido = rol;
                permisosEmitidos = permisos;
                vencimientoEmitido = expiracion;
                return "token-" + jti;
            }
        };
        AccesoRepository accesos = (AccesoRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] { AccesoRepository.class }, (proxy, metodo, args) -> switch (metodo.getName()) {
                case "listarPermisosDeRoles" -> Uni.createFrom().item(permisosDeRoles);
                case "listarExcepcionesDeMiembro" -> Uni.createFrom().item(excepciones);
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
        return new TokenWebService(asociaciones, new ValidadorDeAlcance(establecimientos, puntos), emisor, accesos,
            MINUTOS);
    }

    private UsuarioEmpresaRol asociar(Rol rol, String establecimiento, String puntoEmision) {
        UsuarioEmpresaRol nueva = new UsuarioEmpresaRol();
        nueva.setUsuarioId(usuario);
        nueva.setRuc(RUC);
        nueva.setRol(rol);
        nueva.setEstablecimiento(establecimiento);
        nueva.setPuntoEmision(puntoEmision);
        return nueva;
    }

    private TokenWebResponse emitir(EmitirTokenWebRequest request) {
        return crearServicio().emitir(usuario, RUC, request).await().atMost(Duration.ofSeconds(5));
    }

    private static Throwable causa(Throwable falla) {
        return falla instanceof CompletionException && falla.getCause() != null ? falla.getCause() : falla;
    }

    @Test
    void testDeberiaEmitirUnTokenCortoConElRolDelMiembroYSinAlcanceSiNoTieneRestriccion() {
        asociacion = asociar(Rol.OPERADOR, null, null);
        Instant antes = Instant.now();

        TokenWebResponse respuesta = emitir(null);

        assertEquals(Rol.OPERADOR, rolEmitido);
        assertEquals("OPERADOR", respuesta.getRol());
        assertEquals(RUC, emitido[0]);
        assertNull(emitido[1]);
        assertNull(emitido[2]);
        assertTrue(vencimientoEmitido.isAfter(antes.plusSeconds(MINUTOS * 60L - 5)));
        assertTrue(vencimientoEmitido.isBefore(Instant.now().plusSeconds(MINUTOS * 60L + 5)));
        assertTrue(respuesta.getToken().startsWith("token-"));
    }

    @Test
    void testDeberiaHeredarElAlcanceDelMiembro() {
        asociacion = asociar(Rol.OPERADOR, CODIGO_001, CODIGO_001);

        TokenWebResponse respuesta = emitir(null);

        assertEquals(CODIGO_001, respuesta.getEstablecimiento());
        assertEquals(CODIGO_001, respuesta.getPuntoEmision());
    }

    @Test
    void testDeberiaPermitirAcotarMasElAlcanceDeUnMiembroSinRestriccion() {
        asociacion = asociar(Rol.ADMIN, null, null);
        EmitirTokenWebRequest request = new EmitirTokenWebRequest();
        request.setEstablecimiento(CODIGO_001);
        request.setPuntoEmision(CODIGO_001);

        TokenWebResponse respuesta = emitir(request);

        assertEquals(CODIGO_001, respuesta.getEstablecimiento());
        assertEquals(CODIGO_001, respuesta.getPuntoEmision());
    }

    @Test
    void testDeberiaRechazarUnAlcanceDistintoAlDelMiembro() {
        asociacion = asociar(Rol.OPERADOR, CODIGO_001, null);
        EmitirTokenWebRequest request = new EmitirTokenWebRequest();
        request.setEstablecimiento(CODIGO_002);

        Throwable falla = assertThrows(Throwable.class, () -> emitir(request));

        SinPermisoException sinPermiso = (SinPermisoException) causa(falla);
        assertEquals(IdentidadError.ALCANCE_FUERA_DEL_MIEMBRO, sinPermiso.getError());
    }

    @Test
    void testDeberiaRechazarUnEstablecimientoInexistenteOInactivo() {
        asociacion = asociar(Rol.ADMIN, null, null);
        EmitirTokenWebRequest request = new EmitirTokenWebRequest();
        request.setEstablecimiento(CODIGO_002);

        Throwable falla = assertThrows(Throwable.class, () -> emitir(request));

        assertEquals(IdentidadError.ESTABLECIMIENTO_ACTIVO_NO_ENCONTRADO,
            ((NoEncontradoException) causa(falla)).getError());
    }

    @Test
    void testDeberiaLlevarLosPermisosDelRolConLasExcepcionesDeLaPersona() {
        asociacion = asociar(Rol.OPERADOR, null, null);
        permisosDeRoles = Set.of("emision-comprobantes:write", "inventario:write", "inventario:read");
        excepciones = Map.of("inventario:write", EfectoPermiso.DENEGAR, "reportes:read", EfectoPermiso.CONCEDER);

        emitir(null);

        assertEquals(Set.of("emision-comprobantes:write", "inventario:read", "reportes:read"), permisosEmitidos);
    }

    @Test
    void testDeberiaRechazarAUnUsuarioSinAsociacionALaEmpresa() {
        asociacion = null;

        Throwable falla = assertThrows(Throwable.class, () -> emitir(null));

        assertTrue(causa(falla) instanceof SinAsociacionException);
    }
}
