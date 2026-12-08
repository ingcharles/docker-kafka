package com.facturacion.identidad.application.dto;

/** Un permiso del catálogo: {@code <modulo>:<accion>}. */
public record PermisoCatalogoResponse(String codigo, String modulo, String accion, String descripcion) {
}
