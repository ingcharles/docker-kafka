package com.facturacion.identidad.application.dto;

/** Un rol del catálogo: nombre para mostrar, qué puede hacer y cuántos permisos da por defecto. */
public record RolCatalogoResponse(String codigo, String nombre, String descripcion, boolean sistema, boolean asignable, long permisos) {
}
