package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Días de descanso obligatorio: corren los plazos que terminan en ellos. */
@Entity
@Table(name = "feriado")
public class FeriadoEntity extends CatalogoEntity {

    @Column
    public LocalDate fecha;

    @Column
    public String descripcion;
}
