package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;

/** {@code comprobantesIncluidos} y {@code disponibles} son null en un plan sin tope. */
public record SuscripcionResponse(UUID id, String ruc, String establecimiento, String planCodigo, String planDescripcion,
        PeriodicidadPlan periodicidad, Integer comprobantesIncluidos, int consumidos, Integer disponibles, BigDecimal precio,
        BigDecimal total, BigDecimal pagado, BigDecimal saldo, EstadoSuscripcion estado, LocalDate vigenteDesde,
        LocalDate vigenteHasta, String compradorRazonSocial, UUID facturaId, Instant creadoEn) {
}
