package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Cuerpo de {@code PUT .../permisos/{permiso}}: qué efecto tiene la excepción. */
public record GuardarExcepcionRequest(
    @NotBlank @Pattern(regexp = "CONCEDER|DENEGAR", message = "el efecto debe ser CONCEDER o DENEGAR") String efecto) {
}
