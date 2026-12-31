package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "plan")
public class PlanEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public String categoria;

    @Column
    public String periodicidad;

    @Column(name = "comprobantes_incluidos")
    public BigDecimal comprobantesIncluidos;

    @Column
    public BigDecimal precio;

    @Column(name = "iva_codigo_porcentaje")
    public String ivaCodigoPorcentaje;
}
