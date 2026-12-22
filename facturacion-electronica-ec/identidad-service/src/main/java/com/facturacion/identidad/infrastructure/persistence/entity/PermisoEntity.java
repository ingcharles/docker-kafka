package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Permiso del catálogo (tabla {@code permiso}); {@code modulo} es el código del módulo al que pertenece. */
@Entity
@Table(name = "permiso")
public class PermisoEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String codigo;

    @Column(nullable = false)
    public String modulo;

    @Column(nullable = false)
    public String accion;

    @Column(nullable = false)
    public String descripcion;
}
