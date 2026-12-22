package com.facturacion.identidad.domain.model.valueobject;

/**
 * Un nodo del árbol del menú. Con módulo, ruta y permiso es una pantalla; sin ellos es una carpeta que agrupa otras
 * opciones. {@code padre} es el código de la carpeta donde está (nulo en el primer nivel) y {@code hijos} cuántas
 * opciones cuelgan de esta.
 */
public record OpcionMenu(String codigo, String padre, String modulo, String ruta, String etiqueta, int orden,
        String permiso, String icono, long hijos) {

    public boolean esPantalla() {
        return modulo != null;
    }
}
