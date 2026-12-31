package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 17: porcentajes de IVA y demás tarifas; de aquí sale la tarifa de cada línea, así que cambiar el IVA es cambiar una fila. */
@Entity
@Table(name = "tarifa_impuesto")
public class TarifaImpuestoEntity extends CatalogoEntity {

    @Column(name = "impuesto_codigo")
    public String impuestoCodigo;

    @Column(name = "codigo_porcentaje")
    public String codigoPorcentaje;

    @Column
    public String descripcion;

    @Column
    public BigDecimal tarifa;

    @Column(name = "tipo_tarifa")
    public String tipoTarifa;

    @Column(name = "vigente_desde")
    public LocalDate vigenteDesde;

    @Column(name = "vigente_hasta")
    public LocalDate vigenteHasta;

    @Column
    public boolean predeterminado;
}
