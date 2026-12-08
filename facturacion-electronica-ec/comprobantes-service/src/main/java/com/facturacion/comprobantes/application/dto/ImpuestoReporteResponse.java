package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/**
 * Una fila del reporte de impuestos: base y valor por tipo de impuesto y tarifa. Las notas de crédito restan; los
 * comprobantes anulados o no autorizados no cuentan.
 */
public record ImpuestoReporteResponse(String codigo, String codigoPorcentaje, BigDecimal tarifa, BigDecimal baseImponible,
        BigDecimal valor, long comprobantes) {
}
