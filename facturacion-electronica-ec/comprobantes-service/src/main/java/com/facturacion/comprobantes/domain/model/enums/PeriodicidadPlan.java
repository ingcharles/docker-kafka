package com.facturacion.comprobantes.domain.model.enums;

import java.time.LocalDate;
import java.time.Period;

/** Cada cuánto se contrata un plan prepago; el valor del enum es lo que guardan las tablas. */
public enum PeriodicidadPlan {

    MENSUAL(Period.ofMonths(1)),
    ANUAL(Period.ofYears(1));

    private final Period duracion;

    PeriodicidadPlan(Period duracion) {
        this.duracion = duracion;
    }

    /** Último día (incluido) de una vigencia que empieza en {@code desde}. */
    public LocalDate calcularFin(LocalDate desde) {
        return desde.plus(duracion).minusDays(1);
    }
}
