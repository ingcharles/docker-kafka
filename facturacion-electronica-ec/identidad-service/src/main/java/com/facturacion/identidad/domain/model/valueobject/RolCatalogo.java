package com.facturacion.identidad.domain.model.valueobject;

/** Un rol del catálogo con cuántos permisos da por defecto. {@code sistema} = lo usa el código y no se borra; {@code asignable} = se puede dar a una persona dentro de una empresa. */
public record RolCatalogo(String codigo, String nombre, String descripcion, boolean sistema, boolean asignable, long permisos) {
}
