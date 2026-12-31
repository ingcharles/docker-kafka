package com.facturacion.comprobantes.domain.model.enums;

import java.util.Arrays;
import java.util.List;

/** Grupo comercial de un plan prepago; su nombre es lo que guarda la tabla y lo que ve el usuario. */
public enum CategoriaPlan {

    EMPRENDEDOR("Emprendedor"),
    PYME("Pyme"),
    CORPORATIVO("Corporativo");

    private final String nombre;

    CategoriaPlan(String nombre) {
        this.nombre = nombre;
    }

    public String nombre() {
        return nombre;
    }

    public static List<String> listarNombres() {
        return Arrays.stream(values()).map(CategoriaPlan::nombre).toList();
    }
}
