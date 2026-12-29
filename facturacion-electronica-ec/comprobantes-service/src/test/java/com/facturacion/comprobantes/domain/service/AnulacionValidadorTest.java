package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoIdentificacionSri;
import com.facturacion.comprobantes.domain.model.vo.ReglaAnulacion;

class AnulacionValidadorTest {

    /** Emitido el 5 de diciembre de 2026: el 7 de enero de 2027 es jueves. */
    private static final Instant EMISION = Instant.parse("2026-12-05T15:00:00Z");
    private static final ReglaAnulacion FACTURA = new ReglaAnulacion(7, false, Set.of());
    private static final ReglaAnulacion CON_ACEPTACION = new ReglaAnulacion(7, true, Set.of());

    private static Comprobante crearComprobante(Instant emision, TipoIdentificacionSri receptor) {
        Comprobante comprobante = new Comprobante();
        comprobante.setFechaEmision(emision);
        comprobante.setCompradorTipoIdentificacion(receptor.codigo());
        return comprobante;
    }

    private static Comprobante crearDeCedula() {
        return crearComprobante(EMISION, TipoIdentificacionSri.CEDULA);
    }

    @Test
    void testDeberiaAnularHastaElDiaSieteDelMesSiguiente() {
        assertDoesNotThrow(() -> AnulacionValidador.validar(crearDeCedula(), FACTURA, LocalDate.of(2027, 1, 7), false));
        assertThrows(ErrorNegocioException.class,
            () -> AnulacionValidador.validar(crearDeCedula(), FACTURA, LocalDate.of(2027, 1, 8), false));
    }

    @Test
    void testDeberiaCorrerElPlazoSiCaeEnFinDeSemanaOFeriado() {
        // 7 de febrero de 2027 es domingo; el 8 y el 9 son Carnaval.
        ReglaAnulacion conCarnaval = new ReglaAnulacion(7, false,
            Set.of(LocalDate.of(2027, 2, 8), LocalDate.of(2027, 2, 9)));
        Comprobante enero = crearComprobante(Instant.parse("2027-01-15T15:00:00Z"), TipoIdentificacionSri.CEDULA);

        assertEquals(LocalDate.of(2027, 2, 10), AnulacionValidador.calcularFechaLimite(enero, conCarnaval));
    }

    @Test
    void testDeberiaRechazarAnularUnaFacturaAConsumidorFinal() {
        Comprobante consumidor = crearComprobante(EMISION, TipoIdentificacionSri.CONSUMIDOR_FINAL);

        assertFalse(AnulacionValidador.evaluar(consumidor, FACTURA).permitida());
        assertThrows(ErrorNegocioException.class,
            () -> AnulacionValidador.validar(consumidor, FACTURA, LocalDate.of(2026, 12, 6), true));
    }

    @Test
    void testDeberiaRechazarUnaAnulacionAnteriorALaEmision() {
        assertThrows(ErrorNegocioException.class,
            () -> AnulacionValidador.validar(crearDeCedula(), FACTURA, LocalDate.of(2026, 12, 4), false));
    }

    @Test
    void testDeberiaExigirLaAceptacionDelReceptorSalvoSiEsDelExterior() {
        LocalDate dia = LocalDate.of(2026, 12, 20);

        assertThrows(ErrorNegocioException.class,
            () -> AnulacionValidador.validar(crearDeCedula(), CON_ACEPTACION, dia, false));
        assertDoesNotThrow(() -> AnulacionValidador.validar(crearDeCedula(), CON_ACEPTACION, dia, true));
        assertDoesNotThrow(() -> AnulacionValidador.validar(
            crearComprobante(EMISION, TipoIdentificacionSri.PASAPORTE), CON_ACEPTACION, dia, false));
    }

    @Test
    void testDeberiaNoPonerFechaLimiteSiElTipoNoTienePlazo() {
        assertNull(AnulacionValidador.calcularFechaLimite(crearDeCedula(), new ReglaAnulacion(null, false, Set.of())));
    }
}
