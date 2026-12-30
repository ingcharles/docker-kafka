package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.NotBlank;

public record VerificarSegundoFactorRequest(@NotBlank String desafio, @NotBlank String codigo) {
}
