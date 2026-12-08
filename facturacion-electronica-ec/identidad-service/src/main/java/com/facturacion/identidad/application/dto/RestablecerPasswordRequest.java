package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cambia la contraseña con el token que llegó por correo. */
public record RestablecerPasswordRequest(@NotBlank String token,
        @NotBlank @Size(min = 8, max = 72, message = "la contraseña debe tener entre 8 y 72 caracteres") String passwordNueva) {
}
