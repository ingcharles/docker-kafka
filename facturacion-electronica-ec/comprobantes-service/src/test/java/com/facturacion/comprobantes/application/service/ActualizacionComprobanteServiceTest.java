package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.shared.error.CodigoError;

import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

class ActualizacionComprobanteServiceTest {

    @Test
    void testDeberiaLlevarCadaComandoAlEstadoQueLeCorresponde() {
        assertEquals(EstadoComprobante.FIRMADO,
            ActualizacionComprobanteService.obtenerEstadoDestino(ConstantesMensajeria.COMANDO_MARCAR_FIRMADO));
        assertEquals(EstadoComprobante.FIRMA_FALLIDA,
            ActualizacionComprobanteService.obtenerEstadoDestino(ConstantesMensajeria.COMANDO_MARCAR_FIRMA_FALLIDA));
        assertEquals(EstadoComprobante.NO_AUTORIZADO,
            ActualizacionComprobanteService.obtenerEstadoDestino(ConstantesMensajeria.COMANDO_MARCAR_NO_AUTORIZADO));
        assertEquals(EstadoComprobante.AUTORIZADO,
            ActualizacionComprobanteService.obtenerEstadoDestino(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO));
        assertEquals(EstadoComprobante.NOTIFICADO,
            ActualizacionComprobanteService.obtenerEstadoDestino(ConstantesMensajeria.COMANDO_MARCAR_NOTIFICADO));
    }

    @Test
    void testDeberiaFallarConUnComandoDesconocido() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> ActualizacionComprobanteService.obtenerEstadoDestino("OTRO"));
        assertEquals(CodigoError.COMANDO_DESCONOCIDO, error.getCodigo());
    }
}
