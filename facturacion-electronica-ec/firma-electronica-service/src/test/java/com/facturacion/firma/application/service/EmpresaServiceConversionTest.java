package com.facturacion.firma.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.firma.domain.model.enums.AmbienteSri;
import com.facturacion.firma.shared.error.FirmaError;

class EmpresaServiceConversionTest {

    @Test
    void testDeberiaConvertirUnValorConocido() {
        assertEquals(AmbienteSri.PRODUCCION, EmpresaService.convertirAAmbiente("PRODUCCION"));
    }

    @Test
    void testDeberiaRechazarUnValorDesconocidoConElCatalogoDelServicio() {
        ErrorNegocioException excepcion = assertThrows(ErrorNegocioException.class,
            () -> EmpresaService.convertirAAmbiente("INEXISTENTE"));

        assertEquals(FirmaError.AMBIENTE_INVALIDO, excepcion.getError());
    }
}
