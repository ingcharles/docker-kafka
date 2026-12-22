package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Módulo del menú (tabla {@code modulo}); su código es único y lo referencian permisos y opciones. */
@Entity
@Table(name = "modulo")
public class ModuloEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String codigo;

    @Column(nullable = false)
    public String etiqueta;

    @Column(nullable = false)
    public int orden;

    @Column
    public String icono;
}
