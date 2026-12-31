package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 20: impuestos sobre los que se retiene (renta, IVA, ISD). */
@Entity
@Table(name = "impuesto_retencion")
public class ImpuestoRetencionEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
