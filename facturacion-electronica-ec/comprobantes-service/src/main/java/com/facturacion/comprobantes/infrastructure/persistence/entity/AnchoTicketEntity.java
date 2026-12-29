package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Anchos de papel del ticket: el código son los milímetros. */
@Entity
@Table(name = "ancho_ticket")
public class AnchoTicketEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public BigDecimal columnas;
}
