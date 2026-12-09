package com.facturacion.firma.domain.model.entity;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

/** Los patrones de los DTO deben aceptar lo mismo que los CHECK de la migración V13 (Anexos 21 y 22). */
class EmpresaPatronesTest {

    @Test
    void testDeberiaAceptarUnaResolucionDeAgenteDeRetencionSinCerosALaIzquierda() {
        assertTrue("1".matches(Empresa.PATRON_AGENTE_RETENCION));
        assertTrue("12345678".matches(Empresa.PATRON_AGENTE_RETENCION));
    }

    @Test
    void testDeberiaRechazarUnaResolucionConCeroInicialLetrasOMasDeOchoDigitos() {
        assertFalse("0123".matches(Empresa.PATRON_AGENTE_RETENCION));
        assertFalse("NAC-1".matches(Empresa.PATRON_AGENTE_RETENCION));
        assertFalse("123456789".matches(Empresa.PATRON_AGENTE_RETENCION));
    }

    @Test
    void testDeberiaAceptarSoloLosDosRegimenesRimpe() {
        assertTrue("RIMPE".matches(Empresa.PATRON_REGIMEN_RIMPE));
        assertTrue("NEGOCIO_POPULAR".matches(Empresa.PATRON_REGIMEN_RIMPE));
        assertFalse("rimpe".matches(Empresa.PATRON_REGIMEN_RIMPE));
        assertFalse("GENERAL".matches(Empresa.PATRON_REGIMEN_RIMPE));
    }
}
