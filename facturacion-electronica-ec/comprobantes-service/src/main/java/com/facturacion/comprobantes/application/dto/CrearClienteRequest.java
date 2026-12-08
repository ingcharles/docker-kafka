package com.facturacion.comprobantes.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Alta de un cliente en la libreta de la empresa de la api-key. */
public record CrearClienteRequest(
    @NotBlank @Size(max = 2) String tipoIdentificacion,
    @NotBlank @Size(max = 20) String identificacion,
    @NotBlank @Size(max = 300) String razonSocial,
    @Email @Size(max = 300) String correo,
    @Size(max = 300) String direccion,
    @Size(max = 30) String telefono) {
}
