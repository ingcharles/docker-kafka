package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Régimen RIMPE de la empresa (emprendedor o negocio popular). */
@Entity
@Table(name = "regimen_rimpe")
public class RegimenRimpeEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public String leyenda;
}
