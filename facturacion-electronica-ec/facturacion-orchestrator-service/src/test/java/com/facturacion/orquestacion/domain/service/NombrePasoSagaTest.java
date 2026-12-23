package com.facturacion.orquestacion.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class NombrePasoSagaTest {

    @Test
    void testDeberiaPasarLosEventosEnMayusculaInicialAMayusculasConGuionBajo() {
        assertEquals("COMPROBANTE_CREADO", NombrePasoSaga.normalizar("ComprobanteCreado"));
        assertEquals("SRI_RECHAZADO_RECEPCION", NombrePasoSaga.normalizar("SriRechazadoRecepcion"));
        assertEquals("FIRMAR_COMPROBANTE", NombrePasoSaga.normalizar("FirmarComprobante"));
    }

    @Test
    void testDeberiaSepararLosNombresQueMezclanFormatos() {
        assertEquals("STOCK_CONFIRMAR", NombrePasoSaga.normalizar("StockCONFIRMAR"));
        assertEquals("RESERVAR_STOCK", NombrePasoSaga.normalizar("ReservarStock"));
    }

    @Test
    void testDeberiaDejarIgualLoQueYaTieneElFormatoYLosCodigos() {
        assertEquals("MARCAR_FIRMADO", NombrePasoSaga.normalizar("MARCAR_FIRMADO"));
        assertEquals("ORQ-201", NombrePasoSaga.normalizar("ORQ-201"));
        assertNull(NombrePasoSaga.normalizar(null));
    }
}
