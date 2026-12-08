package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Cuerpo de {@code PUT /accesos/modulos/{codigo}}: el código no se cambia porque lo usan el micro y los permisos. */
public record ActualizarModuloRequest(
    @NotBlank @Size(max = 80) String etiqueta,
    @NotNull @Min(0) @Max(9999) Integer orden,
    @Pattern(regexp = "[a-z][a-z0-9-]{0,39}", message = "el icono es el nombre de uno del catálogo de la librería ui") String icono) {
}
