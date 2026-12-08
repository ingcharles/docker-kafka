package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de ventas: lo autorizado en un día o mes. */
public record VentaPeriodoResponse(String periodo, long cantidad, BigDecimal subtotalSinImpuestos, BigDecimal totalDescuento,
        BigDecimal importeTotal) {
}
