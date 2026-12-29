package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;

class SeleccionAnchoTicketTest {

    private static final AnchoTicket ANCHO_58 = new AnchoTicket(58, 32);
    private static final AnchoTicket ANCHO_80 = new AnchoTicket(80, 48);
    private static final List<AnchoTicket> ANCHOS = List.of(ANCHO_58, ANCHO_80);

    @Test
    void testDeberiaUsarElAnchoPedidoYNoOtroSiNoExiste() {
        assertEquals(ANCHO_58, SeleccionAnchoTicket.elegir(ANCHOS, 58, "80").orElseThrow());
        assertTrue(SeleccionAnchoTicket.elegir(ANCHOS, 76, "80").isEmpty());
    }

    @Test
    void testDeberiaUsarElDeLaEmpresaSiNoSePideNinguno() {
        assertEquals(ANCHO_58, SeleccionAnchoTicket.elegir(ANCHOS, null, "58").orElseThrow());
    }

    @Test
    void testDeberiaUsarElHabitualSiLaEmpresaNoTieneUnoVigente() {
        assertEquals(ANCHO_80, SeleccionAnchoTicket.elegir(ANCHOS, null, null).orElseThrow());
        assertEquals(ANCHO_80, SeleccionAnchoTicket.elegir(ANCHOS, null, "112").orElseThrow());
        assertEquals(ANCHO_58, SeleccionAnchoTicket.elegir(List.of(ANCHO_58), null, null).orElseThrow());
    }
}
