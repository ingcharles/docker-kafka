package com.facturacion.inventario.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "existencia_bodega")
public class ExistenciaBodegaEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "item_id", nullable = false)
    public UUID itemId;

    @Column(name = "bodega_id", nullable = false)
    public UUID bodegaId;

    @Column(name = "cantidad_disponible", nullable = false)
    public BigDecimal cantidadDisponible;

    @Column(name = "cantidad_reservada", nullable = false)
    public BigDecimal cantidadReservada;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
