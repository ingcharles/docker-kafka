package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.shared.error.CodigoError;

class ItemServiceConversionTest {

    @Test
    void testDeberiaConvertirUnValorConocido() {
        assertEquals(TipoItem.SERVICIO, ItemService.convertirATipoItem("SERVICIO"));
    }

    @Test
    void testDeberiaRechazarUnValorDesconocidoConElCatalogoDelServicio() {
        ErrorNegocioException excepcion = assertThrows(ErrorNegocioException.class,
            () -> ItemService.convertirATipoItem("INEXISTENTE"));

        assertEquals(CodigoError.TIPO_ITEM_INVALIDO, excepcion.getError());
    }
}
