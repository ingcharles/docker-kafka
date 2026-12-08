package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de ventas por establecimiento y punto de emisión. */
public record VentaEstablecimientoResponse(String establecimiento, String puntoEmision, long cantidad,
        BigDecimal subtotalSinImpuestos, BigDecimal importeTotal) {
}
