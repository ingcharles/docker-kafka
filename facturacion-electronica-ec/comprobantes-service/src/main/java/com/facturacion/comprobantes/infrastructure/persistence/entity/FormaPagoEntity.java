package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 24: formas de pago, con su vigencia. */
@Entity
@Table(name = "forma_pago")
public class FormaPagoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column(name = "vigente_desde")
    public LocalDate vigenteDesde;

    @Column(name = "vigente_hasta")
    public LocalDate vigenteHasta;

    @Column
    public boolean predeterminado;
}
