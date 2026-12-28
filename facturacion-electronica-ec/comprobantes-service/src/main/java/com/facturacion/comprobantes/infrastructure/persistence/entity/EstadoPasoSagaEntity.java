package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Estados de un paso de la saga (enum EstadoPasoSaga del orquestador), con el nombre que ve la persona. */
@Entity
@Table(name = "estado_paso_saga")
public class EstadoPasoSagaEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
