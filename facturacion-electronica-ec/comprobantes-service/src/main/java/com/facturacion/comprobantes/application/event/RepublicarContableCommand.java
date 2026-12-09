package com.facturacion.comprobantes.application.event;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Comando {@code REPUBLICAR_CONTABLE} de {@code facturacion.comprobante.contable.comandos.v1} (lo manda contabilidad-service
 * cuando le faltan comprobantes o hace la carga histórica de una empresa). Pide un rango de fechas de emisión
 * ({@code desde} incluida, {@code hasta} incluida, hora de Ecuador) o ids concretos; con ids, el rango se ignora.
 */
public record RepublicarContableCommand(
    UUID eventId,
    String tipoComando,
    String empresaRuc,
    LocalDate desde,
    LocalDate hasta,
    List<UUID> comprobanteIds,
    String motivo,
    Instant occurredAt) {
}
