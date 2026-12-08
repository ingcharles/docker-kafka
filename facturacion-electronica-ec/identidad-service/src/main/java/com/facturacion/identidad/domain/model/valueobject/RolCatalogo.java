package com.facturacion.identidad.domain.model.valueobject;

/** Un rol del catálogo con cuántos permisos da por defecto. {@code sistema} = lo usa el código y no se borra. */
public record RolCatalogo(String codigo, String descripcion, boolean sistema, long permisos) {
}
