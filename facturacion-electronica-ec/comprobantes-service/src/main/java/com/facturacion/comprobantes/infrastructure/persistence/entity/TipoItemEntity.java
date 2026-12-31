package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tipos de ítem del inventario (enum TipoItem de inventario-service). */
@Entity
@Table(name = "tipo_item")
public class TipoItemEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
