package com.facturacion.inventario.domain.model.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Existencia de un ítem producto en una bodega. El total del ítem es la suma de sus bodegas. */
public class ExistenciaBodega {

    private UUID id;

    private UUID itemId;

    private UUID bodegaId;

    private BigDecimal cantidadDisponible;

    private BigDecimal cantidadReservada;

    private Instant actualizadoEn;

    public ExistenciaBodega() {
    }

    public ExistenciaBodega(UUID id, UUID itemId, UUID bodegaId, BigDecimal cantidadDisponible, BigDecimal cantidadReservada, Instant actualizadoEn) {
        this.id = id;
        this.itemId = itemId;
        this.bodegaId = bodegaId;
        this.cantidadDisponible = cantidadDisponible;
        this.cantidadReservada = cantidadReservada;
        this.actualizadoEn = actualizadoEn;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getItemId() {
        return itemId;
    }

    public void setItemId(UUID itemId) {
        this.itemId = itemId;
    }

    public UUID getBodegaId() {
        return bodegaId;
    }

    public void setBodegaId(UUID bodegaId) {
        this.bodegaId = bodegaId;
    }

    public BigDecimal getCantidadDisponible() {
        return cantidadDisponible;
    }

    public void setCantidadDisponible(BigDecimal cantidadDisponible) {
        this.cantidadDisponible = cantidadDisponible;
    }

    public BigDecimal getCantidadReservada() {
        return cantidadReservada;
    }

    public void setCantidadReservada(BigDecimal cantidadReservada) {
        this.cantidadReservada = cantidadReservada;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
