package com.facturacion.orquestacion.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class NumeroComprobanteTest {

    @Test
    void testDeberiaArmarElNumeroDesdeLaClaveDeAcceso() {
        assertEquals("001-001-000000128", NumeroComprobante.desdeClaveAcceso("2312202601172203995300110010010000001281906288114"));
    }

    @Test
    void testDeberiaDevolverNuloSiLaClaveNoExisteOEsCorta() {
        assertNull(NumeroComprobante.desdeClaveAcceso(null));
        assertNull(NumeroComprobante.desdeClaveAcceso("123"));
    }
}
