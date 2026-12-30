package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Rol del catálogo (tabla {@code rol}); su código es único y es el que referencian las demás tablas. */
@Entity
@Table(name = "rol")
public class RolEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String codigo;

    @Column(nullable = false)
    public String nombre;

    @Column(nullable = false)
    public String descripcion;

    @Column(nullable = false)
    public boolean sistema;

    @Column(nullable = false)
    public boolean asignable;

    @Column(name = "exige_segundo_factor", nullable = false)
    public boolean exigeSegundoFactor;
}
