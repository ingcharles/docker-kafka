package com.facturacion.comprobantes.application.dto;

import jakarta.validation.constraints.NotNull;

/** Da de baja ({@code false}) o reactiva ({@code true}) a un cliente. */
public record CambiarEstadoClienteRequest(@NotNull Boolean activo) {
}
