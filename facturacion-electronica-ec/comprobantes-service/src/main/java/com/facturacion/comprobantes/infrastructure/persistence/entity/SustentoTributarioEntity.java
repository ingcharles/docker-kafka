package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 5: sustento tributario. */
@Entity
@Table(name = "sustento_tributario")
public class SustentoTributarioEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
