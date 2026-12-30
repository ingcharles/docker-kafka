package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.NotBlank;

public record PrepararSegundoFactorRequest(@NotBlank String desafio) {
}
