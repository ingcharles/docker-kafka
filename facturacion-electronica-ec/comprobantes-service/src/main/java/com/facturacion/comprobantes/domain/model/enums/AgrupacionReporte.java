package com.facturacion.comprobantes.domain.model.enums;

/** Cómo agrupa el reporte de ventas: por día o por mes (hora de Ecuador). */
public enum AgrupacionReporte {
    DIA("day", "YYYY-MM-DD"),
    MES("month", "YYYY-MM");

    private final String truncado;
    private final String formato;

    AgrupacionReporte(String truncado, String formato) {
        this.truncado = truncado;
        this.formato = formato;
    }

    /** Unidad de {@code date_trunc} de Postgres. */
    public String truncado() {
        return truncado;
    }

    /** Patrón de {@code to_char} de Postgres para el rótulo del período. */
    public String formato() {
        return formato;
    }
}
