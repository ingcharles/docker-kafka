package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Lo vendido a un comprador. */
public record VentaCliente(String identificacion, String razonSocial, long cantidad, BigDecimal subtotalSinImpuestos, BigDecimal importeTotal) {
}
