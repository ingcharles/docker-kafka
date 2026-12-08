package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila de ventas netas de un día o mes: facturas más notas de débito menos notas de crédito (importes totales). */
public record VentaNetaResponse(String periodo, BigDecimal facturas, BigDecimal notasDebito, BigDecimal notasCredito,
        BigDecimal ventaNeta) {
}
