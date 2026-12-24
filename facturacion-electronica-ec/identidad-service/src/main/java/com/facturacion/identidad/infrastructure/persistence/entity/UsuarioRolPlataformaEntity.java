package com.facturacion.identidad.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Rol de plataforma de un usuario (tabla {@code usuario_rol_plataforma}); se otorga desde la base. */
@Entity
@Table(name = "usuario_rol_plataforma")
public class UsuarioRolPlataformaEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "usuario_id", nullable = false)
    public UUID usuarioId;

    @Column(nullable = false)
    public String rol;

    @Column(name = "otorgado_en", nullable = false)
    public Instant otorgadoEn;
}
