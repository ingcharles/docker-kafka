package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de ventas por producto o servicio (código principal de la línea): unidades vendidas y valor sin impuestos. */
public record VentaItemResponse(String codigo, String descripcion, BigDecimal cantidad, BigDecimal totalSinImpuestos,
        long comprobantes) {
}
