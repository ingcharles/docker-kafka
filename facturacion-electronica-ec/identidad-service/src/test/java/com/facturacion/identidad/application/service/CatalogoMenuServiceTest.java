package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
import com.facturacion.identidad.application.dto.CrearModuloRequest;
import com.facturacion.identidad.application.dto.CrearOpcionRequest;
import com.facturacion.identidad.application.mapper.AccesoResponseMapper;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionCatalogo;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/** Reglas del catálogo del menú: solo un super administrador cambia, y cada pantalla pide un permiso de su módulo. */
class CatalogoMenuServiceTest {

    private static final UUID SUPER = UUID.randomUUID();
    private static final UUID COMUN = UUID.randomUUID();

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
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();
        servicio.crearOpcion(SUPER, "contabilidad", new CrearOpcionRequest("asientos", "Asientos", 1, "contabilidad:read", "factura"))
            .await().indefinitely();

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

        var opcion = servicio.crearOpcion(SUPER, "contabilidad",
            new CrearOpcionRequest("asientos", "Asientos", 1, "contabilidad:read", "factura")).await().indefinitely();

        assertEquals("asientos", opcion.ruta());
        assertEquals("factura", opcion.icono());
    }

    @Test
    void testDeberiaRechazarUnPermisoDeOtroModulo() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        ApiException error = assertThrows(ErrorNegocioException.class, () -> servicio.crearOpcion(SUPER, "contabilidad",
            new CrearOpcionRequest("asientos", "Asientos", 1, "inventario:read", null)).await().indefinitely());

        assertEquals(IdentidadError.PERMISO_DE_OTRO_MODULO.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaRechazarUnPermisoQueNoExiste() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        assertThrows(NoEncontradoException.class, () -> servicio.crearOpcion(SUPER, "contabilidad",
            new CrearOpcionRequest("asientos", "Asientos", 1, "contabilidad:admin", null)).await().indefinitely());
    }

    @Test
    void testDeberiaRechazarUnaPantallaRepetida() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();
        servicio.crearOpcion(SUPER, "contabilidad", new CrearOpcionRequest("asientos", "Asientos", 1, "contabilidad:read", null))
            .await().indefinitely();

        ApiException error = assertThrows(ConflictoException.class, () -> servicio.crearOpcion(SUPER, "contabilidad",
            new CrearOpcionRequest("asientos", "Otra", 2, "contabilidad:read", null)).await().indefinitely());

        assertEquals(IdentidadError.OPCION_YA_EXISTE.codigo(), error.getError().codigo());
    }

    @Test
    void testDeberiaFallarAlQuitarUnaPantallaQueNoExiste() {
        servicio.crearModulo(SUPER, new CrearModuloRequest("contabilidad", "Contabilidad", 90, null)).await().indefinitely();

        assertThrows(NoEncontradoException.class, () -> servicio.eliminarOpcion(SUPER, "contabilidad", "nada").await().indefinitely());
    }

    /** Solo {@link #SUPER} es super administrador. */
    private static final class SuperAdminSoloSuper extends TokenSuperAdminService {

        SuperAdminSoloSuper() {
            super(null, null, Optional.empty(), 1);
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
        final List<OpcionCatalogo> opciones = new ArrayList<>();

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
            long cuantas = opciones.stream().filter(o -> o.modulo().equals(codigo)).count();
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
        public Uni<ResultadoPagina<OpcionCatalogo>> listarOpciones(int page, int limit, String modulo, List<Orden> orden) {
            return Uni.createFrom().item(new ResultadoPagina<>(List.copyOf(opciones), opciones.size()));
        }

        @Override
        public Uni<OpcionCatalogo> buscarOpcion(String modulo, String ruta) {
            return Uni.createFrom().item(opciones.stream()
                .filter(o -> o.modulo().equals(modulo) && o.ruta().equals(ruta)).findFirst().orElse(null));
        }

        @Override
        public Uni<Void> crearOpcion(OpcionCatalogo opcion) {
            opciones.add(opcion);
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Boolean> actualizarOpcion(OpcionCatalogo opcion) {
            boolean quitada = opciones.removeIf(o -> o.modulo().equals(opcion.modulo()) && o.ruta().equals(opcion.ruta()));
            if (quitada) {
                opciones.add(opcion);
            }
            return Uni.createFrom().item(quitada);
        }

        @Override
        public Uni<Boolean> eliminarOpcion(String modulo, String ruta) {
            return Uni.createFrom().item(opciones.removeIf(o -> o.modulo().equals(modulo) && o.ruta().equals(ruta)));
        }

        @Override
        public Uni<Boolean> existePermiso(String permiso) {
            return Uni.createFrom().item(permisos.contains(permiso));
        }
    }
}
