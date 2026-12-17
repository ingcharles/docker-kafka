package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ApiException;
import com.facturacion.inventario.application.dto.ActualizarCategoriaRequest;
import com.facturacion.inventario.application.dto.CategoriaResponse;
import com.facturacion.inventario.application.dto.CrearCategoriaRequest;
import com.facturacion.inventario.application.mapper.CategoriaResponseMapperImpl;
import com.facturacion.inventario.domain.model.entity.Categoria;
import com.facturacion.inventario.domain.repository.CategoriaRepository;
import com.facturacion.inventario.shared.error.CodigoError;

/** La categoría solo clasifica: se organiza como árbol, con el padre de la misma empresa y sin ciclos. */
class CategoriaServiceTest {

    private static final String RUC = "1722039953001";
    private static final String RUC_AJENO = "1790011674001";

    private final List<Categoria> guardadas = new ArrayList<>();
    private final CategoriaService servicio = new CategoriaService(crearRepositorio(), new CategoriaResponseMapperImpl());

    @Test
    void testDeberiaCrearUnaCategoriaDePrimerNivelSinPadre() {
        CategoriaResponse respuesta = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();

        assertNull(respuesta.getCategoriaPadreId());
        assertEquals("Bebidas", respuesta.getNombre());
    }

    @Test
    void testDeberiaCrearUnaCategoriaHijaConSuPadre() {
        CategoriaResponse padre = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();

        CategoriaResponse hija = servicio.crear(RUC, solicitud("Gaseosas", padre.getId())).await().indefinitely();

        assertEquals(padre.getId(), hija.getCategoriaPadreId());
    }

    @Test
    void testDeberiaRechazarUnPadreInexistente() {
        ApiException error = assertThrows(ApiException.class,
            () -> servicio.crear(RUC, solicitud("Gaseosas", UUID.randomUUID())).await().indefinitely());

        assertEquals(CodigoError.CATEGORIA_NO_ENCONTRADA, error.getError());
    }

    @Test
    void testDeberiaRechazarUnPadreDeOtraEmpresaComoSiNoExistiera() {
        CategoriaResponse ajena = servicio.crear(RUC_AJENO, solicitud("Bebidas", null)).await().indefinitely();

        ApiException error = assertThrows(ApiException.class,
            () -> servicio.crear(RUC, solicitud("Gaseosas", ajena.getId())).await().indefinitely());

        assertEquals(CodigoError.CATEGORIA_NO_ENCONTRADA, error.getError());
    }

    @Test
    void testDeberiaRechazarQueUnaCategoriaSeaSuPropioPadre() {
        CategoriaResponse categoria = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();

        ApiException error = assertThrows(ApiException.class,
            () -> servicio.actualizar(categoria.getId(), cambios("Bebidas", categoria.getId())).await().indefinitely());

        assertEquals(CodigoError.CATEGORIA_PADRE_INVALIDA, error.getError());
    }

    @Test
    void testDeberiaRechazarUnCicloEntreAncestroYDescendiente() {
        CategoriaResponse abuela = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();
        CategoriaResponse madre = servicio.crear(RUC, solicitud("Gaseosas", abuela.getId())).await().indefinitely();
        CategoriaResponse hija = servicio.crear(RUC, solicitud("Sin azúcar", madre.getId())).await().indefinitely();

        ApiException error = assertThrows(ApiException.class,
            () -> servicio.actualizar(abuela.getId(), cambios("Bebidas", hija.getId())).await().indefinitely());

        assertEquals(CodigoError.CATEGORIA_PADRE_INVALIDA, error.getError());
    }

    @Test
    void testDeberiaCambiarElPadreSinCiclo() {
        CategoriaResponse bebidas = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();
        CategoriaResponse lacteos = servicio.crear(RUC, solicitud("Lácteos", null)).await().indefinitely();
        CategoriaResponse leche = servicio.crear(RUC, solicitud("Leche", bebidas.getId())).await().indefinitely();

        CategoriaResponse movida = servicio.actualizar(leche.getId(), cambios("Leche", lacteos.getId()))
            .await().indefinitely();

        assertEquals(lacteos.getId(), movida.getCategoriaPadreId());
        assertEquals(RUC, movida.getRuc());
    }

    @Test
    void testDeberiaQuitarElPadreAlActualizarSinEl() {
        CategoriaResponse padre = servicio.crear(RUC, solicitud("Bebidas", null)).await().indefinitely();
        CategoriaResponse hija = servicio.crear(RUC, solicitud("Gaseosas", padre.getId())).await().indefinitely();

        CategoriaResponse sinPadre = servicio.actualizar(hija.getId(), cambios("Gaseosas", null)).await().indefinitely();

        assertNull(sinPadre.getCategoriaPadreId());
    }

    @Test
    void testDeberiaFallarAlActualizarUnaCategoriaInexistente() {
        ApiException error = assertThrows(ApiException.class,
            () -> servicio.actualizar(UUID.randomUUID(), cambios("X", null)).await().indefinitely());

        assertEquals(CodigoError.CATEGORIA_NO_ENCONTRADA, error.getError());
    }

    private static CrearCategoriaRequest solicitud(String nombre, UUID padreId) {
        CrearCategoriaRequest request = new CrearCategoriaRequest();
        request.setNombre(nombre);
        request.setCategoriaPadreId(padreId);
        return request;
    }

    private static ActualizarCategoriaRequest cambios(String nombre, UUID padreId) {
        ActualizarCategoriaRequest request = new ActualizarCategoriaRequest();
        request.setNombre(nombre);
        request.setCategoriaPadreId(padreId);
        request.setActiva(true);
        return request;
    }

    private CategoriaRepository crearRepositorio() {
        return (CategoriaRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {CategoriaRepository.class}, (proxy, metodo, argumentos) -> {
                switch (metodo.getName()) {
                    case "persist":
                        guardadas.add((Categoria) argumentos[0]);
                        return Uni.createFrom().item(argumentos[0]);
                    case "update":
                        Categoria cambio = (Categoria) argumentos[0];
                        guardadas.replaceAll(categoria -> categoria.getId().equals(cambio.getId()) ? cambio : categoria);
                        return Uni.createFrom().item(cambio);
                    case "findById":
                        return Uni.createFrom().item(guardadas.stream()
                            .filter(categoria -> categoria.getId().equals(argumentos[0])).findFirst().orElse(null));
                    default:
                        throw new UnsupportedOperationException(metodo.getName());
                }
            });
    }
}
