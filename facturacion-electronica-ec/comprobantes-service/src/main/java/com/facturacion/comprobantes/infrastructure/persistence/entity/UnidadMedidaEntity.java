package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Unidad de medida de los ítems. */
@Entity
@Table(name = "unidad_medida")
public class UnidadMedidaEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
