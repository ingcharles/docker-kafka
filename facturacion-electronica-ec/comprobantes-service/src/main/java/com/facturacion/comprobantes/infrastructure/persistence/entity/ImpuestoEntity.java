package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 16: impuestos (IVA, ICE, IRBPNR). */
@Entity
@Table(name = "impuesto")
public class ImpuestoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
