package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Facturas, notas de débito y notas de crédito autorizadas de un período; la venta neta suma las dos primeras y resta la última. */
public record VentaNetaPeriodo(String periodo, BigDecimal facturas, BigDecimal notasDebito, BigDecimal notasCredito) {

    public BigDecimal calcularVentaNeta() {
        return facturas.add(notasDebito).subtract(notasCredito);
    }
}
