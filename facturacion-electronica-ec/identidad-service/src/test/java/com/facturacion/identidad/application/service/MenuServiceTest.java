package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.application.dto.MenuResponse;
import com.facturacion.identidad.application.mapper.MenuResponseMapper;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.model.valueobject.ExcepcionPermiso;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.model.valueobject.PermisoDeRol;
import com.facturacion.identidad.domain.model.valueobject.RolCatalogo;
import com.facturacion.identidad.domain.repository.RolPlataformaRepository;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.shared.exception.SinAsociacionException;

class MenuServiceTest {

    private static final String RUC = "1722039953001";
    private static final Duration ESPERA = Duration.ofSeconds(5);
    private final UUID usuarioId = UUID.randomUUID();
    private final UUID miembroId = UUID.randomUUID();
    private Boolean conEmpresaConsultada;

    private static final Map<String, Set<String>> PERMISOS_POR_ROL = Map.of(
        "USUARIO", Set.of("cuenta-usuario:access", "cuenta-usuario:read", "cuenta-usuario:write"),
        "LECTURA", Set.of("inventario:access", "inventario:read"),
        "ADMIN", Set.of("inventario:access", "inventario:read", "inventario:write", "reportes-ventas:access",
            "reportes-ventas:read", "reportes-inventario:access", "reportes-inventario:read"),
        "SUPER_ADMIN", Set.of("super-administracion:access", "super-administracion:read"));

    private static final List<OpcionMenu> OPCIONES = List.of(
        carpeta("cuenta-usuario", null, "Mi cuenta", 10, "usuario"),
        carpeta("reportes", null, "Reportes", 30, "reportes"),
        carpeta("inventario", null, "Inventario", 30, "inventario"),
        carpeta("plataforma", null, "Plataforma", 120, "catalogo"),
        carpeta("reportes-ventas", "reportes", "Ventas", 10, null),
        carpeta("reportes-inventario", "reportes", "Inventario", 30, null),
        carpeta("reportes-inventario-stock", "reportes-inventario", "Stock", 10, null),
        pantalla("cuenta-usuario.perfil", "cuenta-usuario", "cuenta-usuario", "perfil", "Mi perfil", 10, "cuenta-usuario:read", null),
        pantalla("inventario.items", "inventario", "inventario", "items", "Ítems", 10, "inventario:read", "ver"),
        pantalla("inventario.ajustes", "inventario", "inventario", "ajustes", "Ajustes", 20, "inventario:write", null),
        pantalla("super-administracion.catalogos", "plataforma", "super-administracion", "catalogos", "Catálogos del SRI", 10,
            "super-administracion:read", null),
        pantalla("reportes-ventas.ventas", "reportes-ventas", "reportes-ventas", "ventas", "Ventas por día o mes", 10,
            "reportes-ventas:read", null),
        pantalla("reportes-inventario.valoracion", "reportes-inventario-stock", "reportes-inventario", "valoracion", "Valoración",
            10, "reportes-inventario:read", null));

    private static OpcionMenu carpeta(String codigo, String padre, String etiqueta, int orden, String icono) {
        return new OpcionMenu(codigo, padre, null, null, etiqueta, orden, null, icono, 0);
    }

    private static OpcionMenu pantalla(String codigo, String padre, String modulo, String ruta, String etiqueta, int orden,
            String permiso, String icono) {
        return new OpcionMenu(codigo, padre, modulo, ruta, etiqueta, orden, permiso, icono, 0);
    }

    @Test
    void testDeberiaPedirSinLasOpcionesDeEmpresaCuandoElUsuarioNoTieneNinguna() {
        crear(null, Map.of()).obtener(usuarioId, null).await().atMost(ESPERA);

        assertFalse(conEmpresaConsultada);
    }

    @Test
    void testDeberiaPedirTodasLasOpcionesCuandoElUsuarioPerteneceAUnaEmpresa() {
        crear(Rol.LECTURA, Map.of()).obtener(usuarioId, null).await().atMost(ESPERA);

        assertTrue(conEmpresaConsultada);
    }

    private MenuService crear(Rol rol, Map<String, EfectoPermiso> excepciones) {
        return crear(rol, excepciones, false);
    }

    private MenuService crear(Rol rol, Map<String, EfectoPermiso> excepciones, boolean esSuperAdmin) {
        UsuarioEmpresaRolRepository miembros = (UsuarioEmpresaRolRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] { UsuarioEmpresaRolRepository.class }, (proxy, metodo, args) -> {
                if ("findByUsuarioId".equals(metodo.getName())) {
                    return Uni.createFrom().item(rol == null ? List.of() : List.of(new UsuarioEmpresaRol()));
                }
                if (rol == null) {
                    return Uni.createFrom().nullItem();
                }
                UsuarioEmpresaRol miembro = new UsuarioEmpresaRol();
                miembro.setId(miembroId);
                miembro.setUsuarioId(usuarioId);
                miembro.setRuc(RUC);
                miembro.setRol(rol);
                return Uni.createFrom().item(miembro);
            });
        AccesoRepository acceso = new AccesoRepository() {
            @Override
            public Uni<Set<String>> listarPermisosDeRoles(Collection<String> roles) {
                Set<String> permisos = new TreeSet<>();
                roles.forEach(r -> permisos.addAll(PERMISOS_POR_ROL.getOrDefault(r, Set.of())));
                return Uni.createFrom().item(permisos);
            }

            @Override
            public Uni<Map<String, EfectoPermiso>> listarExcepcionesDeMiembro(UUID id) {
                return Uni.createFrom().item(excepciones);
            }

            @Override
            public Uni<List<OpcionMenu>> listarOpcionesMenu(boolean conEmpresa) {
                conEmpresaConsultada = conEmpresa;
                return Uni.createFrom().item(OPCIONES);
            }


            @Override
            public Uni<ResultadoPagina<RolCatalogo>> listarRoles(int page, int limit, Boolean asignable, List<Orden> orden) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<ResultadoPagina<PermisoCatalogo>> listarPermisos(int page, int limit, String modulo, String texto,
                    List<Orden> orden) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<ResultadoPagina<PermisoDeRol>> listarPermisosDeRol(int page, int limit, String rol, Boolean asignado,
                    List<Orden> orden) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<ResultadoPagina<ExcepcionPermiso>> listarExcepciones(int page, int limit, UUID miembroId,
                    List<Orden> orden) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<Boolean> existeRol(String rol) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<PermisoCatalogo> buscarPermiso(String permiso) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<Void> asignarPermisoARol(String rol, String permiso) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<Boolean> quitarPermisoDeRol(String rol, String permiso) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<Void> guardarExcepcion(UUID miembroId, String permiso, EfectoPermiso efecto) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Uni<Boolean> eliminarExcepcion(UUID miembroId, String permiso) {
                throw new UnsupportedOperationException();
            }
        };
        RolPlataformaRepository plataforma = id -> Uni.createFrom().item(esSuperAdmin ? List.of(TokenSuperAdminService.ROL_SUPER_ADMIN) : List.of());
        return new MenuService(miembros, acceso, new MenuResponseMapper(), plataforma);
    }

    @Test
    void testDeberiaDarSoloLaCuentaCuandoNoSePideEmpresa() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, null).await().atMost(ESPERA);

        assertEquals(1, menu.getOpciones().size());
        assertEquals("cuenta-usuario", menu.getOpciones().get(0).getCodigo());
        assertFalse(menu.getPermisos().contains("inventario:read"));
    }

    @Test
    void testDeberiaSumarLosPermisosDelRolEnLaEmpresa() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertEquals(RUC, menu.getRuc());
        assertEquals(List.of("cuenta-usuario", "inventario", "reportes"), menu.getOpciones().stream().map(m -> m.getCodigo()).toList());
        assertEquals(2, menu.getOpciones().get(1).getOpciones().size());
    }

    @Test
    void testDeberiaOcultarLasPantallasQueExigenUnPermisoQueElRolNoTiene() {
        MenuResponse menu = crear(Rol.LECTURA, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertEquals(List.of("items"), menu.getOpciones().get(1).getOpciones().stream().map(o -> o.getRuta()).toList());
    }

    @Test
    void testDeberiaConcederUnPermisoQueElRolNoDa() {
        MenuResponse menu = crear(Rol.LECTURA, Map.of("inventario:write", EfectoPermiso.CONCEDER))
            .obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertTrue(menu.getPermisos().contains("inventario:write"));
        assertEquals(2, menu.getOpciones().get(1).getOpciones().size());
    }

    @Test
    void testDeberiaDenegarUnPermisoQueElRolDa() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of("inventario:write", EfectoPermiso.DENEGAR))
            .obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertFalse(menu.getPermisos().contains("inventario:write"));
        assertEquals(1, menu.getOpciones().get(1).getOpciones().size());
    }

    @Test
    void testDeberiaOcultarElModuloCuandoSeLeDeniegaElAcceso() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of("inventario:access", EfectoPermiso.DENEGAR))
            .obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertEquals(List.of("cuenta-usuario", "reportes"), menu.getOpciones().stream().map(m -> m.getCodigo()).toList());
    }

    @Test
    void testDeberiaRechazarUnaEmpresaALaQueNoPertenece() {
        MenuService servicio = crear(null, Map.of());

        assertThrows(SinAsociacionException.class, () -> servicio.obtener(usuarioId, RUC).await().atMost(ESPERA));
    }
    @Test
    void testDeberiaAgruparLosReportesEnSubmenusDentroDeSuGrupoPadre() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        var reportes = menu.getOpciones().stream().filter(g -> "reportes".equals(g.getCodigo())).findFirst().orElseThrow();
        assertEquals(List.of("reportes-ventas", "reportes-inventario"),
            reportes.getOpciones().stream().map(s -> s.getCodigo()).toList());
        assertEquals("ventas", reportes.getOpciones().get(0).getOpciones().get(0).getRuta());
        assertEquals("reportes-ventas", reportes.getOpciones().get(0).getOpciones().get(0).getModulo());
    }

    @Test
    void testDeberiaArmarSubmenusDeVariosNivelesSinLimite() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        var reportes = menu.getOpciones().stream().filter(g -> "reportes".equals(g.getCodigo())).findFirst().orElseThrow();
        var inventario = reportes.getOpciones().get(1);
        var stock = inventario.getOpciones().get(0);
        assertEquals("reportes-inventario-stock", stock.getCodigo());
        assertEquals("valoracion", stock.getOpciones().get(0).getRuta());
        assertEquals("reportes", stock.getIcono());
    }

    @Test
    void testDeberiaDevolverElMenuComoJsonAnidadoEnOpciones() throws Exception {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        String json = new ObjectMapper().writerWithDefaultPrettyPrinter().writeValueAsString(menu);

        assertTrue(json.contains("\"opciones\""));
        assertFalse(json.contains("\"grupos\""));
        assertFalse(json.contains("\"subgrupos\""));
    }

    @Test
    void testDeberiaOcultarSoloElSubmenuCuyoPermisoSeDeniega() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of("reportes-inventario:read", EfectoPermiso.DENEGAR))
            .obtener(usuarioId, RUC).await().atMost(ESPERA);

        var reportes = menu.getOpciones().stream().filter(g -> "reportes".equals(g.getCodigo())).findFirst().orElseThrow();
        assertEquals(List.of("reportes-ventas"), reportes.getOpciones().stream().map(s -> s.getCodigo()).toList());
    }

    @Test
    void testDeberiaNoMostrarElGrupoDeReportesSiNoHayPermisoDeNinguno() {
        MenuResponse menu = crear(Rol.LECTURA, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        assertFalse(menu.getOpciones().stream().anyMatch(g -> "reportes".equals(g.getCodigo())));
    }

    @Test
    void testDeberiaDarIconoAlModuloYHeredarloALaOpcionQueNoTieneUnoPropio() {
        MenuResponse menu = crear(Rol.ADMIN, Map.of()).obtener(usuarioId, RUC).await().atMost(ESPERA);

        var inventario = menu.getOpciones().stream().filter(m -> "inventario".equals(m.getCodigo())).findFirst().orElseThrow();
        assertEquals("inventario", inventario.getIcono());
        assertEquals("ver", inventario.getOpciones().get(0).getIcono());
        assertEquals("inventario", inventario.getOpciones().get(1).getIcono());
    }
}
