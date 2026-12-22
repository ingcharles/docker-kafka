package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

import com.facturacion.identidad.domain.model.enums.EfectoPermiso;

/** Excepción sobre el rol de un usuario en una empresa (tabla {@code usuario_empresa_rol_permiso}). */
@Entity
@Table(name = "usuario_empresa_rol_permiso")
public class ExcepcionPermisoEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "usuario_empresa_rol_id", nullable = false)
    public UUID miembroId;

    @Column(nullable = false)
    public String permiso;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public EfectoPermiso efecto;
}
