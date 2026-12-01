package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.inventario.domain.model.enums.TipoCategoria;
import com.facturacion.inventario.shared.error.CodigoError;

class CategoriaServiceConversionTest {

    @Test
    void testDeberiaConvertirUnValorConocido() {
        assertEquals(TipoCategoria.AMBOS, CategoriaService.convertirATipoCategoria("AMBOS"));
    }

    @Test
    void testDeberiaRechazarUnValorDesconocidoConElCatalogoDelServicio() {
        ErrorNegocioException excepcion = assertThrows(ErrorNegocioException.class,
            () -> CategoriaService.convertirATipoCategoria("INEXISTENTE"));

        assertEquals(CodigoError.TIPO_CATEGORIA_INVALIDO, excepcion.getError());
    }
}
