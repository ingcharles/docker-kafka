package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Cuerpo de {@code PUT /accesos/opciones-menu/{codigo}}: las mismas reglas que al crearla (el código no cambia). */
public record ActualizarOpcionMenuRequest(
    @Pattern(regexp = PatronesMenu.CODIGO, message = PatronesMenu.MENSAJE_PADRE) String padre,
    @NotBlank @Size(max = 80) String etiqueta,
    @NotNull @Min(0) @Max(9999) Integer orden,
    @Pattern(regexp = PatronesMenu.ICONO, message = PatronesMenu.MENSAJE_ICONO) String icono,
    @Pattern(regexp = PatronesMenu.MODULO, message = PatronesMenu.MENSAJE_MODULO) String modulo,
    @Pattern(regexp = PatronesMenu.RUTA, message = PatronesMenu.MENSAJE_RUTA) @Size(max = 60) String ruta,
    @Size(max = 60) String permiso) {
}
