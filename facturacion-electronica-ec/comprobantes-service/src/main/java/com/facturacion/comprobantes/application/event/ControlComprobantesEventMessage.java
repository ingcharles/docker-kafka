package com.facturacion.comprobantes.application.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Totales de control de un día: por {@code (fechaEmision, tipoComprobante, ambiente)} de una empresa, lo que este servicio
 * contó como emitido (AUTORIZADO y NOTIFICADO) y, aparte, lo anulado. Contabilidad los compara con su propio agregado para
 * detectar comprobantes que no llegaron. Va en {@code facturacion.comprobante.contable.eventos.v1} con clave = RUC.
 */
public record ControlComprobantesEventMessage(
    int schemaVersion,
    UUID eventId,
    String eventType,
    Instant occurredAt,
    String empresaRuc,
    LocalDate fechaEmision,
    String tipoComprobante,
    String ambiente,
    Totales emitidos,
    Totales anulados) {

    /** Suma de un grupo de comprobantes y su resumen de impuestos por {@code (codigo, codigoPorcentaje)}. */
    public record Totales(long cantidad, BigDecimal subtotalSinImpuestos, BigDecimal importeTotal,
            List<ImpuestoControl> impuestos) {
    }

    public record ImpuestoControl(String codigo, String codigoPorcentaje, BigDecimal baseImponible, BigDecimal valor) {
    }
}
