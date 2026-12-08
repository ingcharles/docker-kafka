package com.facturacion.identidad.application.dto;

/** Una pantalla de un módulo. */
public record OpcionCatalogoResponse(String modulo, String ruta, String etiqueta, int orden, String permiso, String icono) {
}
