package com.facturacion.identidad.domain.model.valueobject;

/** Una pantalla de un módulo: la ruta dentro del micro, su texto, su icono y el permiso que hace falta para verla. */
public record OpcionCatalogo(String modulo, String ruta, String etiqueta, int orden, String permiso, String icono) {
}
