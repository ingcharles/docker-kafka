package com.facturacion.comprobantes.application.dto;

import java.time.LocalDate;

/** Si el comprobante se puede anular, hasta cuándo y si el receptor debe aceptarlo. */
public record CondicionAnulacionResponse(boolean permitida, String motivo, LocalDate fechaLimite, boolean requiereAceptacion) {
}
