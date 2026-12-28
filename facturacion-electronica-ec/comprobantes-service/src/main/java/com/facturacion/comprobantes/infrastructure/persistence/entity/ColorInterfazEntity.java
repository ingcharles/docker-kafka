package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Colores principales de la interfaz: el código es la clase CSS que aplica la aplicación. */
@Entity
@Table(name = "color_interfaz")
public class ColorInterfazEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public String hex;
}
