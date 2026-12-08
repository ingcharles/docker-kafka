package com.facturacion.comprobantes.application.dto;

import java.time.Instant;
import java.util.UUID;

public record ClienteResponse(
    UUID id,
    String empresaRuc,
    String tipoIdentificacion,
    String identificacion,
    String razonSocial,
    String correo,
    String direccion,
    String telefono,
    boolean activo,
    Instant creadoEn,
    Instant actualizadoEn) {
}
