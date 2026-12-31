package com.facturacion.commons.time;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

class RangoFechasTest {

    private static final LocalDate HOY = LocalDate.of(2026, 12, 31);

    @Test
    void testDeberiaAceptarUnRangoOrdenadoDeUnSoloDiaOAbierto() {
        assertDoesNotThrow(() -> RangoFechas.exigirOrdenado(HOY.minusDays(1), HOY));
        assertDoesNotThrow(() -> RangoFechas.exigirOrdenado(HOY, HOY));
        assertDoesNotThrow(() -> RangoFechas.exigirOrdenado(null, HOY));
        assertDoesNotThrow(() -> RangoFechas.exigirOrdenado(HOY, null));
    }

    @Test
    void testDeberiaRechazarUnDesdePosteriorAlHasta() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> RangoFechas.exigirOrdenado(HOY, HOY.minusDays(1)));

        assertEquals(ErrorComun.RANGO_DE_FECHAS_INVERTIDO, error.getError());
    }
}
