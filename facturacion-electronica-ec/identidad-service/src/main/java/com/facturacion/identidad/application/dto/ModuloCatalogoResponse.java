package com.facturacion.identidad.application.dto;

/** Un módulo del menú con el icono que muestra el shell y cuántas pantallas tiene. */
public record ModuloCatalogoResponse(String codigo, String etiqueta, int orden, String icono, long opciones) {
}
