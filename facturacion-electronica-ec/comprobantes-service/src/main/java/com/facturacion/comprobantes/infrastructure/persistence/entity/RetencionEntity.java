package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 20/21: códigos de retención con su porcentaje y vigencia. */
@Entity
@Table(name = "retencion")
public class RetencionEntity extends CatalogoEntity {

    @Column(name = "impuesto_codigo")
    public String impuestoCodigo;

    @Column
    public String codigo;

    @Column(name = "vigente_desde")
    public LocalDate vigenteDesde;

    @Column
    public String descripcion;

    @Column
    public BigDecimal porcentaje;

    @Column(name = "porcentaje_maximo")
    public BigDecimal porcentajeMaximo;

    @Column(name = "vigente_hasta")
    public LocalDate vigenteHasta;

    @Column
    public boolean predeterminado;
}
