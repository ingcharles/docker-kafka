package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Cómo se agrupan los reportes por periodo (enum AgrupacionReporte). */
@Entity
@Table(name = "agrupacion_reporte")
public class AgrupacionReporteEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
