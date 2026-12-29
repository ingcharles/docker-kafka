package com.facturacion.inventario.application.event;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Mensaje transportado por el tópico {@code facturacion.inventario.comandos.v1}.
 * {@code empresaRuc} es la empresa del comprobante: RESERVAR solo acepta ítems de esa empresa.
 * {@code tipoComando} distingue RESERVAR (con {@code items} — al crear un
 * comprobante), CONFIRMAR (al autorizarse en el SRI, escribe el kardex) y
 * LIBERAR (al rechazarse/cancelarse, sin efecto contable), DEVOLVER (nota de crédito), INGRESAR (liquidación de
 * compra) y REVERSAR (comprobante anulado). Enviado siempre
 * por {@code facturacion-orchestrator-service}.
 */
public record StockCommandMessage(
    UUID eventId,
    String tipoComando,
    UUID comprobanteId,
    String empresaRuc,
    List<ItemCantidadPayload> items,
    /** Número visible del comprobante (001-001-000000128); null en comandos anteriores a este campo. */
    String numeroDocumento,
    /** DEVOLVER: la factura de la que salió la mercadería. */
    UUID comprobanteOrigenId,
    Instant occurredAt) {
}
