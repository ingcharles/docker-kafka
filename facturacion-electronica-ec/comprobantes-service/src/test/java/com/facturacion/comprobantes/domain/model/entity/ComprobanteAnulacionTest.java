package com.facturacion.comprobantes.domain.model.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.EnumSet;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;

class ComprobanteAnulacionTest {

    private static Comprobante comprobante(EstadoComprobante estado) {
        Comprobante comprobante = new Comprobante();
        comprobante.setEstado(estado);
        return comprobante;
    }

    @Test
    void testDeberiaPermitirAnularSoloLoQueElSriAutorizo() {
        assertTrue(EstadoComprobante.AUTORIZADO.puedeAnularse());
        assertTrue(EstadoComprobante.NOTIFICADO.puedeAnularse());
        for (EstadoComprobante estado : EnumSet.complementOf(EnumSet.of(EstadoComprobante.AUTORIZADO, EstadoComprobante.NOTIFICADO))) {
            assertFalse(estado.puedeAnularse(), estado.name());
        }
    }

    @Test
    void testDeberiaRegistrarElMotivoYLaFechaAlAnular() {
        Comprobante comprobante = comprobante(EstadoComprobante.NOTIFICADO);
        Instant fecha = Instant.parse("2026-12-05T05:00:00Z");

        comprobante.marcarAnulado("Error en el comprador", fecha);

        assertEquals(EstadoComprobante.ANULADO, comprobante.getEstado());
        assertEquals("Error en el comprador", comprobante.getMotivoAnulacion());
        assertEquals(fecha, comprobante.getAnuladoEn());
    }

    @Test
    void testDeberiaRechazarAnularUnComprobanteYaAnuladoOQueNoSeAutorizo() {
        assertThrows(IllegalStateException.class, () -> comprobante(EstadoComprobante.ANULADO).marcarAnulado("x", Instant.now()));
        assertThrows(IllegalStateException.class, () -> comprobante(EstadoComprobante.FIRMADO).marcarAnulado("x", Instant.now()));
    }

    @Test
    void testDeberiaNoContarUnComprobanteAnuladoComoEmitido() {
        assertFalse(EstadoComprobante.ANULADO.esContadoComoEmitido());
    }
}
