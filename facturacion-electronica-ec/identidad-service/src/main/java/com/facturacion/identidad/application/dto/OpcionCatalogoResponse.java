package com.facturacion.identidad.application.dto;

/** Una opción del menú tal como se administra: pantalla (con módulo, ruta y permiso) o carpeta, y cuántas opciones tiene dentro. */
public record OpcionCatalogoResponse(String codigo, String padre, String modulo, String ruta, String etiqueta, int orden,
        String permiso, String icono, long hijos) {
}
