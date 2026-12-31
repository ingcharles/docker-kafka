package com.facturacion.comprobantes.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Plan que contrata una empresa; con {@code establecimiento} solo lo gasta ese establecimiento. */
public record CrearSuscripcionRequest(
        @NotBlank @Pattern(regexp = "\\d{13}", message = "el RUC debe tener 13 dígitos") String ruc,
        @Pattern(regexp = "\\d{3}", message = "el establecimiento debe tener 3 dígitos") String establecimiento,
        @NotBlank String planCodigo,
        @NotBlank String compradorRazonSocial,
        String compradorDireccion,
        @Email String compradorCorreo) {
}
