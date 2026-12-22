package com.facturacion.identidad.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Usuario con poder de super administrador (tabla {@code usuario_super_admin}); se otorga desde la base. */
@Entity
@Table(name = "usuario_super_admin")
public class SuperAdminEntity extends PanacheEntityBase {

    @Id
    @Column(name = "usuario_id")
    public UUID usuarioId;

    @Column(name = "otorgado_en", nullable = false)
    public Instant otorgadoEn;
}
