package com.facturacion.identidad.domain.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PoliticaContrasenaTest {

    @Test
    void testDeberiaRechazarLasContrasenasDeLaListaSinImportarMayusculas() {
        assertTrue(PoliticaContrasena.esComun("Password123"));
        assertTrue(PoliticaContrasena.esComun(" 12345678 "));
    }

    @Test
    void testDeberiaRechazarUnSoloCaracterRepetido() {
        assertTrue(PoliticaContrasena.esComun("aaaaaaaaaa"));
    }

    @Test
    void testDeberiaAceptarUnaContrasenaQueNoEstaEnLaLista() {
        assertFalse(PoliticaContrasena.esComun("Passw0rd!123"));
    }
}
