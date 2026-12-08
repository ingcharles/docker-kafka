package com.facturacion.firma.domain.model.enums;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ClaveConfiguracionTest {

    @Test
    void testDeberiaReconocerLasClavesDeColor() {
        assertTrue(ClaveConfiguracion.esDeColor("empresa.color1"));
        assertTrue(ClaveConfiguracion.esDeColor("empresa.color2"));
        assertFalse(ClaveConfiguracion.esDeColor("ride.logo"));
        assertFalse(ClaveConfiguracion.esDeColor(null));
    }

    @Test
    void testDeberiaAceptarSoloColoresRrggbbConAlmohadilla() {
        assertTrue(ClaveConfiguracion.esColorValido("#1A73E8"));
        assertTrue(ClaveConfiguracion.esColorValido(" #1a73e8 "));
        assertFalse(ClaveConfiguracion.esColorValido("1A73E8"));
        assertFalse(ClaveConfiguracion.esColorValido("#FFF"));
        assertFalse(ClaveConfiguracion.esColorValido("#GGGGGG"));
        assertFalse(ClaveConfiguracion.esColorValido(null));
    }

    @Test
    void testDeberiaNormalizarElColorAMayusculas() {
        assertEquals("#1A73E8", ClaveConfiguracion.normalizarColor(" #1a73e8 "));
    }
}
