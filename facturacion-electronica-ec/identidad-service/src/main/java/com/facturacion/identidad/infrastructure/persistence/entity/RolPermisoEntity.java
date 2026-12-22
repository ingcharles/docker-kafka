package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Permiso que da un rol (tabla {@code rol_permiso}); guarda los códigos de rol y de permiso. */
@Entity
@Table(name = "rol_permiso")
public class RolPermisoEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String rol;

    @Column(nullable = false)
    public String permiso;
}
