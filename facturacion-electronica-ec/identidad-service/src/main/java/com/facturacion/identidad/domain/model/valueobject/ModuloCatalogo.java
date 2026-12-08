package com.facturacion.identidad.domain.model.valueobject;

/** Un módulo del menú con su icono y cuántas pantallas (opciones) tiene. */
public record ModuloCatalogo(String codigo, String etiqueta, int orden, String icono, long opciones) {
}
