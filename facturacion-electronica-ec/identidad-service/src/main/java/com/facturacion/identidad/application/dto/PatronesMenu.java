package com.facturacion.identidad.application.dto;

/** Formatos y mensajes de validación que comparten los cuerpos que crean y cambian una opción del menú. */
final class PatronesMenu {

    static final String CODIGO = "[a-z][a-z0-9.-]{1,79}";
    static final String MENSAJE_CODIGO = "el código va en minúsculas, números, puntos y guiones";
    static final String MENSAJE_PADRE = "el padre es el código de otra opción";
    static final String ICONO = "[a-z][a-z0-9-]{0,39}";
    static final String MENSAJE_ICONO = "el icono es el nombre de uno del catálogo de la librería ui";
    static final String MODULO = "[a-z][a-z0-9-]{1,39}";
    static final String MENSAJE_MODULO = "el código del módulo va en minúsculas, números y guiones";
    static final String RUTA = "[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*";
    static final String MENSAJE_RUTA = "la ruta va en minúsculas, números y guiones, con / entre niveles";

    private PatronesMenu() {
    }
}
