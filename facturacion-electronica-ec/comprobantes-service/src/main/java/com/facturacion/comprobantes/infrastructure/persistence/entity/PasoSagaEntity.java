package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Pasos que registra la saga del orquestador (eventos, comandos y notas de auditoría), con el nombre que ve la persona. */
@Entity
@Table(name = "paso_saga")
public class PasoSagaEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
