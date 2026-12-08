package com.facturacion.identidad.domain.model.valueobject;

/** Una pantalla del menú con los datos de su módulo, tal como está en el catálogo. */
public record OpcionMenu(String modulo, String etiquetaModulo, int ordenModulo, String iconoModulo, String ruta,
        String etiqueta, int orden, String permiso, String icono) {
}
