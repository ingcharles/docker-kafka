package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.UUID;

import org.junit.jupiter.api.Test;

class ReservaStockReferenciaTest {

    private static final UUID COMPROBANTE = UUID.fromString("01a2a377-0798-73d7-b3d6-2349cc964eaa");

    @Test
    void testDeberiaDejarElNumeroDelDocumentoJuntoAlIdDelComprobante() {
        assertEquals("001-001-000000128 · comprobante:" + COMPROBANTE, ReservaStockService.armarReferencia(COMPROBANTE, "001-001-000000128"));
    }

    @Test
    void testDeberiaDejarSoloElIdSiNoSeConoceElNumero() {
        assertEquals("comprobante:" + COMPROBANTE, ReservaStockService.armarReferencia(COMPROBANTE, null));
        assertEquals("comprobante:" + COMPROBANTE, ReservaStockService.armarReferencia(COMPROBANTE, " "));
    }
}
