package com.facturacion.identidad.application.dto;

/** Un rol del catálogo y cuántos permisos da por defecto. */
public record RolCatalogoResponse(String codigo, String descripcion, boolean sistema, long permisos) {
}
