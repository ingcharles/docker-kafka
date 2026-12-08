package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de ventas por forma de pago (Tabla 24 del SRI). */
public record VentaFormaPagoResponse(String formaPago, String descripcion, long comprobantes, BigDecimal total) {
}
