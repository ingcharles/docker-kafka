package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Lo vendido por establecimiento y punto de emisión. */
public record VentaEstablecimiento(String establecimiento, String puntoEmision, long cantidad, BigDecimal subtotalSinImpuestos, BigDecimal importeTotal) {
}
