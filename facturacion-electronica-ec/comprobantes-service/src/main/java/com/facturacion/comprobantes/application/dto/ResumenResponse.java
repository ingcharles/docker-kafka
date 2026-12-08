package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Resumen del panel de inicio de un período: {@code autorizados} cuenta AUTORIZADO y NOTIFICADO; {@code rechazados},
 * NO_AUTORIZADO, FIRMA_FALLIDA y STOCK_INSUFICIENTE; {@code pendientes}, BORRADOR y FIRMADO (aún en el flujo).
 */
public record ResumenResponse(LocalDate desde, LocalDate hasta, long total, long autorizados, long rechazados, long pendientes,
        long anulados, BigDecimal importeAutorizado, List<EstadoConteoResponse> porEstado) {
}
