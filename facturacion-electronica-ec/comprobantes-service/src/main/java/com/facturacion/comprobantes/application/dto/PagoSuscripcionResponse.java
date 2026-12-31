package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record PagoSuscripcionResponse(UUID id, String formaPago, BigDecimal valor, BigDecimal valorRetenido, String referencia,
        LocalDate pagadoEn, Instant creadoEn) {
}
