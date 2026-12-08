package com.facturacion.comprobantes.application.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Constancia de que el comprobante se anuló en el portal del SRI. {@code fechaAnulacion} (yyyy-MM-dd, hora de Ecuador) es
 * opcional: sin ella se toma hoy.
 */
public record AnularComprobanteRequest(@NotBlank @Size(max = 300) String motivo, LocalDate fechaAnulacion) {
}
