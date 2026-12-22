package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Estado de una saga de emisión con su nombre en español, para las pantallas de operaciones. */
@Entity
@Table(name = "estado_saga")
public class EstadoSagaEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
