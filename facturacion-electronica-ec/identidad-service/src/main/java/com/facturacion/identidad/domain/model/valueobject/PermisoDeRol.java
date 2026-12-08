package com.facturacion.identidad.domain.model.valueobject;

/** Un permiso del catálogo visto desde un rol: {@code asignado} dice si ese rol lo da por defecto. */
public record PermisoDeRol(String permiso, String modulo, String accion, String descripcion, boolean asignado) {
}
