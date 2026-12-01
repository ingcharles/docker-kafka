package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.shared.error.IdentidadError;

class UsuarioServiceConversionTest {

    @Test
    void testDeberiaConvertirUnValorConocido() {
        assertEquals(Rol.OPERADOR, UsuarioService.convertirARol("OPERADOR"));
    }

    @Test
    void testDeberiaRechazarUnValorDesconocidoConElCatalogoDelServicio() {
        ErrorNegocioException excepcion = assertThrows(ErrorNegocioException.class,
            () -> UsuarioService.convertirARol("INEXISTENTE"));

        assertEquals(IdentidadError.ROL_INVALIDO, excepcion.getError());
    }
}
