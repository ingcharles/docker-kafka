package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ApiException;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.application.dto.ActualizarModuloRequest;
import com.facturacion.identidad.application.dto.ActualizarOpcionMenuRequest;
import com.facturacion.identidad.application.dto.CrearModuloRequest;
import com.facturacion.identidad.application.dto.CrearOpcionMenuRequest;
import com.facturacion.identidad.application.mapper.AccesoResponseMapper;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/** Reglas del catálogo del menú: solo un super administrador cambia, y cada pantalla pide un permiso de su módulo. */
class CatalogoMenuServiceTest {

    private static final UUID SUPER = UUID.randomUUID();
    private static final UUID COMUN = UUID.randomUUID();
    private static final String CARPETA = "mi-empresa";

    private RepositorioEnMemoria repositorio;
    private CatalogoMenuService servicio;

    @BeforeEach
    void prepararServicio() {
        repositorio = new RepositorioEnMemoria();
        servicio = new CatalogoMenuService(repositorio, new SuperAdminSoloSuper(), new AccesoResponseMapper());
    }

    @Test
    void testDeberiaCrearUnModuloConSusPermisosYDevolverloConSuIcono() {
        var creado = servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, "catalogo"))
            .await().indefinitely();

        assertEquals("contabilidad", creado.codigo());
        assertEquals("catalogo", creado.icono());
        assertTrue(repositorio.permisos.containsAll(Set.of("contabilidad:access", "contabilidad:read", "contabilidad:write")));
    }

    @Test
    void testDeberiaRechazarUnModuloRepetidoConConflicto() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        ApiException error = assertThrows(ConflictoException.class,
            () -> servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Otra", 91, null)).await().indefinitely());

        assertEquals(IdentidadError.MODULO_YA_EXISTE.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaExigirSerSuperAdministradorParaCambiarElMenu() {
        assertThrows(SinPermisoException.class,
            () -> servicio.crearModulo(COMUN, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely());
        assertThrows(SinPermisoException.class,
            () -> servicio.actualizarModulo(COMUN, "inventario", new ActualizarModuloRequest("X", 1, null)).await().indefinitely());
        assertThrows(SinPermisoException.class, () -> servicio.eliminarModulo(COMUN, "inventario").await().indefinitely());
    }

    @Test
    void testDeberiaCambiarElIconoDeUnModuloExistente() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        var actualizado = servicio.actualizarModulo(SUPER, "contabilidad", new ActualizarModuloRequest("Contable", 95, "reportes"))
            .await().indefinitely();

        assertEquals("Contable", actualizado.etiqueta());
        assertEquals("reportes", actualizado.icono());
    }

    @Test
    void testDeberiaFallarAlCambiarUnModuloQueNoExiste() {
        assertThrows(NoEncontradoException.class,
            () -> servicio.actualizarModulo(SUPER, "no-existe", new ActualizarModuloRequest("X", 1, null)).await().indefinitely());
    }

    @Test
    void testDeberiaNoBorrarUnModuloQueTodaviaTienePantallas() {
        crearModuloConPantalla();

        ApiException error = assertThrows(ConflictoException.class,
            () -> servicio.eliminarModulo(SUPER, "contabilidad").await().indefinitely());

        assertEquals(IdentidadError.MODULO_CON_OPCIONES.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaBorrarUnModuloSinPantallasConSusPermisos() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        servicio.eliminarModulo(SUPER, "contabilidad").await().indefinitely();

        assertTrue(repositorio.modulos.isEmpty());
        assertTrue(repositorio.permisos.isEmpty());
    }

    @Test
    void testDeberiaCrearUnaPantallaConSuIcono() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        var opcion = servicio.crearOpcion(SUPER, pantalla("contabilidad.asientos", CARPETA, "contabilidad:read", "factura"))
            .await().indefinitely();

        assertEquals("asientos", opcion.ruta());
        assertEquals("factura", opcion.icono());
        assertEquals(CARPETA, opcion.padre());
    }

    @Test
    void testDeberiaRechazarUnPermisoDeOtroModulo() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        ApiException error = assertThrows(ErrorNegocioException.class, () -> servicio
            .crearOpcion(SUPER, pantalla("contabilidad.asientos", CARPETA, "inventario:read", null)).await().indefinitely());

        assertEquals(IdentidadError.PERMISO_DE_OTRO_MODULO.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaRechazarUnPermisoQueNoExiste() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        assertThrows(NoEncontradoException.class, () -> servicio
            .crearOpcion(SUPER, pantalla("contabilidad.asientos", CARPETA, "contabilidad:admin", null)).await().indefinitely());
    }

    @Test
    void testDeberiaRechazarUnCodigoRepetido() {
        crearModuloConPantalla();

        ApiException error = assertThrows(ConflictoException.class, () -> servicio
            .crearOpcion(SUPER, pantalla("contabilidad.asientos", CARPETA, "contabilidad:read", null)).await().indefinitely());

        assertEquals(IdentidadError.OPCION_YA_EXISTE.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaRechazarUnaRutaDeModuloQueYaTieneOtraPantalla() {
        crearModuloConPantalla();

        assertThrows(ConflictoException.class, () -> servicio.crearOpcion(SUPER,
            new CrearOpcionMenuRequest("contabilidad.otra", CARPETA, "Otra", 2, null, "contabilidad", "asientos", "contabilidad:read"))
            .await().indefinitely());
    }

    @Test
    void testDeberiaRechazarUnaPantallaIncompletaOSinCarpeta() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        ApiException sinPermiso = assertThrows(ErrorNegocioException.class, () -> servicio.crearOpcion(SUPER,
            new CrearOpcionMenuRequest("a", CARPETA, "A", 1, null, "contabilidad", "asientos", null)).await().indefinitely());
        assertThrows(ErrorNegocioException.class, () -> servicio.crearOpcion(SUPER,
            new CrearOpcionMenuRequest("b", null, "B", 1, null, "contabilidad", "asientos", "contabilidad:read")).await().indefinitely());

        assertEquals(IdentidadError.OPCION_INVALIDA.codigo(), sinPermiso.getError().codigo());
    }

    @Test
    void testDeberiaCrearCarpetasDeVariosNiveles() {
        servicio.crearOpcion(SUPER, carpeta("reportes", null)).await().indefinitely();
        servicio.crearOpcion(SUPER, carpeta("reportes-ventas", "reportes")).await().indefinitely();

        var nieta = servicio.crearOpcion(SUPER, carpeta("reportes-ventas-detalle", "reportes-ventas")).await().indefinitely();

        assertEquals("reportes-ventas", nieta.padre());
        assertEquals(null, nieta.modulo());
    }

    @Test
    void testDeberiaRechazarUnPadreQueEsUnaPantalla() {
        crearModuloConPantalla();

        ApiException error = assertThrows(ErrorNegocioException.class, () -> servicio
            .crearOpcion(SUPER, carpeta("dentro", "contabilidad.asientos")).await().indefinitely());

        assertEquals(IdentidadError.OPCION_PADRE_INVALIDO.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaRechazarUnPadreQueEsDescendienteDeLaOpcion() {
        servicio.crearOpcion(SUPER, carpeta("reportes", null)).await().indefinitely();
        servicio.crearOpcion(SUPER, carpeta("reportes-ventas", "reportes")).await().indefinitely();
        servicio.crearOpcion(SUPER, carpeta("detalle", "reportes-ventas")).await().indefinitely();

        ApiException error = assertThrows(ErrorNegocioException.class, () -> servicio
            .actualizarOpcion(SUPER, "reportes", new ActualizarOpcionMenuRequest("detalle", "Reportes", 30, null, null, null, null))
            .await().indefinitely());

        assertEquals(IdentidadError.OPCION_PADRE_INVALIDO.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaRechazarUnaOpcionQueEsPadreDeSiMisma() {
        assertThrows(ErrorNegocioException.class, () -> servicio
            .actualizarOpcion(SUPER, CARPETA, new ActualizarOpcionMenuRequest(CARPETA, "Mi empresa", 10, null, null, null, null))
            .await().indefinitely());
    }

    @Test
    void testDeberiaFallarAlUsarUnPadreQueNoExiste() {
        assertThrows(NoEncontradoException.class,
            () -> servicio.crearOpcion(SUPER, carpeta("hijo", "no-existe")).await().indefinitely());
    }

    @Test
    void testDeberiaMoverUnaPantallaAOtraCarpeta() {
        crearModuloConPantalla();
        servicio.crearOpcion(SUPER, carpeta("contabilidad-carpeta", null)).await().indefinitely();

        var movida = servicio.actualizarOpcion(SUPER, "contabilidad.asientos", new ActualizarOpcionMenuRequest(
            "contabilidad-carpeta", "Asientos", 2, null, "contabilidad", "asientos", "contabilidad:read")).await().indefinitely();

        assertEquals("contabilidad-carpeta", movida.padre());
    }

    @Test
    void testDeberiaNoBorrarUnaCarpetaQueTodaviaTieneOpciones() {
        crearModuloConPantalla();

        ApiException error = assertThrows(ConflictoException.class,
            () -> servicio.eliminarOpcion(SUPER, CARPETA).await().indefinitely());

        assertEquals(IdentidadError.OPCION_CON_HIJOS.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaBorrarUnaCarpetaVacia() {
        servicio.crearOpcion(SUPER, carpeta("vacia", null)).await().indefinitely();

        servicio.eliminarOpcion(SUPER, "vacia").await().indefinitely();

        assertTrue(repositorio.opciones.stream().noneMatch(o -> "vacia".equals(o.codigo())));
    }

    @Test
    void testDeberiaFallarAlQuitarUnaOpcionQueNoExiste() {
        assertThrows(NoEncontradoException.class, () -> servicio.eliminarOpcion(SUPER, "nada").await().indefinitely());
    }

    @Test
    void testDeberiaExigirSerSuperAdministradorParaCambiarLasOpciones() {
        assertThrows(SinPermisoException.class,
            () -> servicio.crearOpcion(COMUN, carpeta("x", null)).await().indefinitely());
        assertThrows(SinPermisoException.class, () -> servicio.eliminarOpcion(COMUN, CARPETA).await().indefinitely());
    }

    private void crearModuloConPantalla() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();
        servicio.crearOpcion(SUPER, pantalla("contabilidad.asientos", CARPETA, "contabilidad:read", null)).await().indefinitely();
    }

    private static CrearOpcionMenuRequest carpeta(String codigo, String padre) {
        return new CrearOpcionMenuRequest(codigo, padre, "Carpeta " + codigo, 1, null, null, null, null);
    }

    private static CrearOpcionMenuRequest pantalla(String codigo, String padre, String permiso, String icono) {
        return new CrearOpcionMenuRequest(codigo, padre, "Asientos", 1, icono, "contabilidad", "asientos", permiso);
    }

    /** Solo {@link #SUPER} es super administrador. */
    private static final class SuperAdminSoloSuper extends TokenSuperAdminService {

        SuperAdminSoloSuper() {
            super(null, null, 1);
        }

        @Override
        public Uni<Void> exigirSuperAdmin(UUID usuarioId) {
            return SUPER.equals(usuarioId)
                ? Uni.createFrom().voidItem()
                : Uni.createFrom().failure(new SinPermisoException(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO));
        }
    }

    private static final class RepositorioEnMemoria implements CatalogoMenuRepository {

        final Map<String, ModuloCatalogo> modulos = new LinkedHashMap<>();
        final Set<String> permisos = new java.util.TreeSet<>();
        final List<OpcionMenu> opciones = new ArrayList<>();

        RepositorioEnMemoria() {
            opciones.add(new OpcionMenu(CARPETA, null, null, null, "Mi empresa", 10, null, "empresa", 0));
        }

        @Override
        public Uni<ResultadoPagina<ModuloCatalogo>> listarModulos(int page, int limit, String texto, List<Orden> orden) {
            return Uni.createFrom().item(new ResultadoPagina<>(List.copyOf(modulos.values()), modulos.size()));
        }

        @Override
        public Uni<ModuloCatalogo> buscarModulo(String codigo) {
            ModuloCatalogo modulo = modulos.get(codigo);
            if (modulo == null) {
                return Uni.createFrom().nullItem();
            }
            long cuantas = opciones.stream().filter(o -> codigo.equals(o.modulo())).count();
            return Uni.createFrom().item(new ModuloCatalogo(codigo, modulo.etiqueta(), modulo.orden(), modulo.icono(), cuantas));
        }

        @Override
        public Uni<Void> crearModulo(String codigo, String etiqueta, int orden, String icono) {
            modulos.put(codigo, new ModuloCatalogo(codigo, etiqueta, orden, icono, 0));
            permisos.addAll(Set.of(codigo + ":access", codigo + ":read", codigo + ":write"));
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Boolean> actualizarModulo(String codigo, String etiqueta, int orden, String icono) {
            if (!modulos.containsKey(codigo)) {
                return Uni.createFrom().item(false);
            }
            modulos.put(codigo, new ModuloCatalogo(codigo, etiqueta, orden, icono, 0));
            return Uni.createFrom().item(true);
        }

        @Override
        public Uni<Void> eliminarModulo(String codigo) {
            modulos.remove(codigo);
            permisos.removeIf(permiso -> permiso.startsWith(codigo + ":"));
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<ResultadoPagina<OpcionMenu>> listarOpciones(int page, int limit, String padre, String modulo, String texto,
                List<Orden> orden) {
            return Uni.createFrom().item(new ResultadoPagina<>(List.copyOf(opciones), opciones.size()));
        }

        @Override
        public Uni<OpcionMenu> buscarOpcion(String codigo) {
            return Uni.createFrom().item(opciones.stream().filter(o -> o.codigo().equals(codigo)).findFirst()
                .map(o -> conHijos(o)).orElse(null));
        }

        @Override
        public Uni<OpcionMenu> buscarPantalla(String modulo, String ruta) {
            return Uni.createFrom().item(opciones.stream()
                .filter(o -> modulo.equals(o.modulo()) && ruta.equals(o.ruta())).findFirst().orElse(null));
        }

        @Override
        public Uni<Void> crearOpcion(OpcionMenu opcion) {
            opciones.add(opcion);
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Boolean> actualizarOpcion(OpcionMenu opcion) {
            boolean quitada = opciones.removeIf(o -> o.codigo().equals(opcion.codigo()));
            if (quitada) {
                opciones.add(opcion);
            }
            return Uni.createFrom().item(quitada);
        }

        @Override
        public Uni<Void> eliminarOpcion(String codigo) {
            opciones.removeIf(o -> o.codigo().equals(codigo));
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Boolean> existePermiso(String permiso) {
            return Uni.createFrom().item(permisos.contains(permiso));
        }

        private OpcionMenu conHijos(OpcionMenu o) {
            long hijos = opciones.stream().filter(h -> o.codigo().equals(h.padre())).count();
            return new OpcionMenu(o.codigo(), o.padre(), o.modulo(), o.ruta(), o.etiqueta(), o.orden(), o.permiso(), o.icono(), hijos);
        }
    }
}
