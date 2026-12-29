package com.facturacion.comprobantes.application.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Se anuló un comprobante que puede haber movido el inventario: el orquestador pide deshacer el movimiento. Viaja por el
 * mismo tópico que {@code ComprobanteCreado}.
 */
public record ComprobanteAnuladoEventMessage(
    UUID eventId,
    UUID comprobanteId,
    String eventType,
    String empresaRuc,
    String claveAcceso,
    String tipoComprobante,
    Instant occurredAt) {
}
