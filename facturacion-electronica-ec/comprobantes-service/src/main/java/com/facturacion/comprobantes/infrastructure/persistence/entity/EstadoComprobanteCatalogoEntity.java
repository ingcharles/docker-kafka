package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Estados de un comprobante (enum EstadoComprobante), con el nombre que ve la persona. */
@Entity
@Table(name = "estado_comprobante")
public class EstadoComprobanteCatalogoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
