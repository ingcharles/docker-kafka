package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Una fila del reporte de retenciones emitidas: lo retenido por tipo de impuesto y código de retención. */
public record RetencionReporteResponse(String codigo, String codigoRetencion, BigDecimal porcentaje, BigDecimal baseImponible,
        BigDecimal valorRetenido, long comprobantes) {
}
