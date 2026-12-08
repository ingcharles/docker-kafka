package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Cuerpo de {@code POST /accesos/modulos/{codigo}/opciones}. */
public record CrearOpcionRequest(
    @NotBlank @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*", message = "la ruta va en minúsculas, números y guiones, con / entre niveles") @Size(max = 60) String ruta,
    @NotBlank @Size(max = 80) String etiqueta,
    @NotNull @Min(0) @Max(9999) Integer orden,
    @NotBlank @Size(max = 60) String permiso,
    @Pattern(regexp = "[a-z][a-z0-9-]{0,39}", message = "el icono es el nombre de uno del catálogo de la librería ui") String icono) {
}
