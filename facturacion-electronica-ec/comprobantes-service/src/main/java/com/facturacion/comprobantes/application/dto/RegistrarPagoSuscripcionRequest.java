package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Pago recibido; {@code valorRetenido} es lo que el cliente retuvo y {@code pagadoEn} vacío es hoy. */
public record RegistrarPagoSuscripcionRequest(
        @NotBlank String formaPago,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal valor,
        @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal valorRetenido,
        @Size(max = 100) String referencia,
        LocalDate pagadoEn) {
}
