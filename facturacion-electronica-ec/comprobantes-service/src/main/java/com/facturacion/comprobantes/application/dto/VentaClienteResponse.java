package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de ventas por cliente: lo autorizado a un comprador en el período. */
public record VentaClienteResponse(String identificacion, String razonSocial, long cantidad, BigDecimal subtotalSinImpuestos,
        BigDecimal importeTotal) {
}
