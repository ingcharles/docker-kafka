package com.facturacion.commons.error.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.error.ApiErrorResponse;

/** Un JSON mal formado es un 400 con el formato de error de siempre, no un 500, y sin detalles internos de JSON-B. */
class JsonInvalidoExceptionMapperTest {

    @Test
    void testDeberiaResponder400ConElCodigoDelCatalogo() {
        ApiErrorResponse cuerpo = JsonInvalidoExceptionMapper.construirCuerpo();

        assertEquals(400, cuerpo.getStatus());
        assertEquals("Bad Request", cuerpo.getError());
        assertEquals("GEN-400-005", cuerpo.getCodigo());
    }

    @Test
    void testDeberiaUsarElTextoGenericoDelCatalogoSinDetalles() {
        ApiErrorResponse cuerpo = JsonInvalidoExceptionMapper.construirCuerpo();

        assertEquals("El cuerpo de la petición no es un JSON válido o un valor no corresponde al tipo del campo.",
            cuerpo.getMessage());
        assertNull(cuerpo.getDetails());
    }
}
