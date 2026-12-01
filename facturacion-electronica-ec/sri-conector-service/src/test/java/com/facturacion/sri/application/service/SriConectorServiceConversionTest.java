package com.facturacion.sri.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.sri.domain.model.enums.AmbienteSri;
import com.facturacion.sri.shared.error.SriError;

class SriConectorServiceConversionTest {

    @Test
    void testDeberiaConvertirUnValorConocido() {
        assertEquals(AmbienteSri.PRODUCCION, SriConectorService.convertirAAmbiente("PRODUCCION"));
    }

    @Test
    void testDeberiaRechazarUnValorDesconocidoConElCatalogoDelServicio() {
        ErrorNegocioException excepcion = assertThrows(ErrorNegocioException.class,
            () -> SriConectorService.convertirAAmbiente("INEXISTENTE"));

        assertEquals(SriError.AMBIENTE_DEL_COMANDO_INVALIDO, excepcion.getError());
    }
}
