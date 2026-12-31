package com.facturacion.comprobantes.domain.model.enums;

import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.ANULADO;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.AUTORIZADO;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.BORRADOR;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.FIRMADO;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.FIRMA_FALLIDA;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.NOTIFICADO;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.NO_AUTORIZADO;
import static com.facturacion.comprobantes.domain.model.enums.EstadoComprobante.STOCK_INSUFICIENTE;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;

class EstadoComprobanteTest {

    @Test
    void testDeberiaDevolverCupoSoloEnLosRechazosDefinitivos() {
        List<EstadoComprobante> conDevolucion = Arrays.stream(EstadoComprobante.values())
            .filter(EstadoComprobante::esRechazoDefinitivo)
            .toList();

        assertEquals(List.of(FIRMA_FALLIDA, NO_AUTORIZADO, STOCK_INSUFICIENTE), conDevolucion);
    }

    @Test
    void testDeberiaAvanzarElCicloDeVidaPorElCaminoFeliz() {
        assertTrue(BORRADOR.esTransicionPermitidaA(FIRMADO));
        assertTrue(FIRMADO.esTransicionPermitidaA(AUTORIZADO));
        assertTrue(AUTORIZADO.esTransicionPermitidaA(NOTIFICADO));
    }

    @Test
    void testDeberiaAvanzarTambienHaciaLosFinalesDeError() {
        assertTrue(BORRADOR.esTransicionPermitidaA(FIRMA_FALLIDA));
        assertTrue(FIRMADO.esTransicionPermitidaA(NO_AUTORIZADO));
    }

    @Test
    void testDeberiaNoRetrocederNiRepetirUnEstado() {
        assertFalse(AUTORIZADO.esTransicionPermitidaA(FIRMADO));
        assertFalse(AUTORIZADO.esTransicionPermitidaA(AUTORIZADO));
        assertFalse(NOTIFICADO.esTransicionPermitidaA(AUTORIZADO));
        assertFalse(FIRMADO.esTransicionPermitidaA(BORRADOR));
        assertFalse(FIRMADO.esTransicionPermitidaA(FIRMADO));
    }

    @Test
    void testDeberiaDistinguirUnComandoQueSaltaPasosDeUnoRepetidoOAtrasado() {
        // Fuera de orden (el firmado no se aplicó): debe fallar visible, no descartarse.
        assertTrue(BORRADOR.esSaltoDePasos(AUTORIZADO));
        assertTrue(BORRADOR.esSaltoDePasos(NO_AUTORIZADO));
        assertTrue(BORRADOR.esSaltoDePasos(NOTIFICADO));
        assertTrue(FIRMADO.esSaltoDePasos(NOTIFICADO));
        // Repetidos, atrasados o ya válidos: no saltan pasos.
        assertFalse(FIRMADO.esSaltoDePasos(FIRMADO));
        assertFalse(AUTORIZADO.esSaltoDePasos(FIRMADO));
        assertFalse(AUTORIZADO.esSaltoDePasos(AUTORIZADO));
        assertFalse(BORRADOR.esSaltoDePasos(FIRMADO));
        assertFalse(FIRMADO.esSaltoDePasos(AUTORIZADO));
        assertFalse(NOTIFICADO.esSaltoDePasos(AUTORIZADO));
    }

    @Test
    void testDeberiaNoSaltarPasosNiSalirDeUnEstadoFinal() {
        assertFalse(BORRADOR.esTransicionPermitidaA(AUTORIZADO));
        assertFalse(BORRADOR.esTransicionPermitidaA(NOTIFICADO));
        for (EstadoComprobante destino : EstadoComprobante.values()) {
            assertFalse(FIRMA_FALLIDA.esTransicionPermitidaA(destino), "FIRMA_FALLIDA -> " + destino);
            assertFalse(NO_AUTORIZADO.esTransicionPermitidaA(destino), "NO_AUTORIZADO -> " + destino);
            assertFalse(NOTIFICADO.esTransicionPermitidaA(destino), "NOTIFICADO -> " + destino);
            assertFalse(ANULADO.esTransicionPermitidaA(destino), "ANULADO -> " + destino);
        }
    }
}
