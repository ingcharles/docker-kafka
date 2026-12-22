package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/**
 * Lo que comparten todas las tablas de catálogo: el {@code id} (UUID v7) como clave primaria, si la fila está activa y
 * cuándo cambió. La clave natural de cada catálogo (código, o código más vigencia) es un {@code UNIQUE} de su tabla.
 */
@MappedSuperclass
public abstract class CatalogoEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public boolean activo;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
