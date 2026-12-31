package com.facturacion.commons.time;

import java.time.LocalDate;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

/** Regla de los filtros «desde/hasta» de los listados: los dos extremos son opcionales, pero no pueden venir cruzados. */
public final class RangoFechas {

    private RangoFechas() {
    }

    public static void exigirOrdenado(LocalDate desde, LocalDate hasta) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw new ErrorNegocioException(ErrorComun.RANGO_DE_FECHAS_INVERTIDO, desde, hasta);
        }
    }
}
