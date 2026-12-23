package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Lo retenido por tipo de impuesto y código de retención. */
public record RetencionAgrupada(String codigo, String codigoRetencion, BigDecimal porcentaje, BigDecimal baseImponible, BigDecimal valorRetenido, long comprobantes) {
}
