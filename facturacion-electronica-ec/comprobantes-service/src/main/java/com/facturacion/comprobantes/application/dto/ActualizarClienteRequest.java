package com.facturacion.comprobantes.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cambio de los datos de un cliente; la identificación no cambia (identifica al cliente). */
public record ActualizarClienteRequest(
    @NotBlank @Size(max = 2) String tipoIdentificacion,
    @NotBlank @Size(max = 300) String razonSocial,
    @Email @Size(max = 300) String correo,
    @Size(max = 300) String direccion,
    @Size(max = 30) String telefono) {
}
