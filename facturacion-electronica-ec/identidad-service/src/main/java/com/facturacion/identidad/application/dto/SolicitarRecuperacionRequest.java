package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** Pide el correo de recuperación de contraseña. */
public record SolicitarRecuperacionRequest(@NotBlank @Email String email) {
}
