package com.facturacion.identidad.application.dto;

/** Un permiso del catálogo visto desde un rol: {@code asignado} dice si ese rol lo da por defecto. */
public record PermisoDeRolResponse(String permiso, String modulo, String accion, String descripcion, boolean asignado) {
}
