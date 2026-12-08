package com.facturacion.identidad.domain.model.valueobject;

/** Un permiso del catálogo: {@code <modulo>:<accion>} con su descripción. */
public record PermisoCatalogo(String codigo, String modulo, String accion, String descripcion) {
}
