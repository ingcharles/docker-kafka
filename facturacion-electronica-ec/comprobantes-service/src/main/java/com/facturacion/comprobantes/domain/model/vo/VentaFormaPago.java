package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Lo cobrado con una forma de pago. */
public record VentaFormaPago(String formaPago, String descripcion, long comprobantes, BigDecimal total) {
}
