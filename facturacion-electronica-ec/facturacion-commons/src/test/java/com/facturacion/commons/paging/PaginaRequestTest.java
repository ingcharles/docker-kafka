package com.facturacion.commons.paging;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

class PaginaRequestTest {

    private static final Set<String> CAMPOS = Set.of("fechaEmision", "estado");
    private static final Orden POR_DEFECTO = new Orden("fechaEmision", false);

    private static PaginaRequest pedir(String sort) {
        PaginaRequest request = new PaginaRequest();
        request.setSort(sort);
        return request;
    }

    @Test
    void testDeberiaUsarElOrdenPorDefectoSinSort() {
        assertEquals(List.of(POR_DEFECTO), pedir(null).ordenar(CAMPOS, POR_DEFECTO));
        assertEquals(List.of(POR_DEFECTO), pedir("  ").ordenar(CAMPOS, POR_DEFECTO));
    }

    @Test
    void testDeberiaLeerVariosCriteriosConSuDireccion() {
        assertEquals(List.of(new Orden("estado", true), new Orden("fechaEmision", false)),
            pedir("estado,asc;fechaEmision,DESC").ordenar(CAMPOS, POR_DEFECTO));
        assertEquals(List.of(new Orden("estado", true)), pedir("estado").ordenar(CAMPOS, POR_DEFECTO));
    }

    @Test
    void testDeberiaRechazarUnCampoQueNoEstaEnLaListaBlanca() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> pedir("claveAcceso,asc").ordenar(CAMPOS, POR_DEFECTO));
        assertEquals(ErrorComun.ORDEN_INVALIDO, error.getError());
    }

    @Test
    void testDeberiaRechazarUnaDireccionDesconocida() {
        assertThrows(ErrorNegocioException.class, () -> pedir("estado,arriba").ordenar(CAMPOS, POR_DEFECTO));
    }
}
