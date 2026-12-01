package com.facturacion.comprobantes.domain.model.entity;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;

import org.junit.jupiter.api.Test;

class ItemLocalTest {

    private static final Instant AHORA = Instant.parse("2026-12-01T10:00:00Z");

    private static ItemLocal crearItemActualizadoEn(Instant actualizadoEn) {
        ItemLocal item = new ItemLocal();
        item.setActualizadoEn(actualizadoEn);
        return item;
    }

    @Test
    void testDeberiaDetectarUnEventoMasAntiguoQueLaReplicaVigente() {
        assertTrue(crearItemActualizadoEn(AHORA.minusSeconds(5)).esAnteriorA(crearItemActualizadoEn(AHORA)));
    }

    @Test
    void testDeberiaAplicarUnEventoMasNuevoOConLaMismaFecha() {
        assertFalse(crearItemActualizadoEn(AHORA.plusSeconds(5)).esAnteriorA(crearItemActualizadoEn(AHORA)));
        assertFalse(crearItemActualizadoEn(AHORA).esAnteriorA(crearItemActualizadoEn(AHORA)));
    }

    @Test
    void testDeberiaAplicarElEventoSiAlgunaDeLasDosFechasFalta() {
        assertFalse(crearItemActualizadoEn(null).esAnteriorA(crearItemActualizadoEn(AHORA)));
        assertFalse(crearItemActualizadoEn(AHORA).esAnteriorA(crearItemActualizadoEn(null)));
    }
}
