package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Ventas autorizadas de un día o mes (hora de Ecuador). */
public record VentaPeriodo(String periodo, long cantidad, BigDecimal subtotalSinImpuestos, BigDecimal totalDescuento, BigDecimal importeTotal) {
}
