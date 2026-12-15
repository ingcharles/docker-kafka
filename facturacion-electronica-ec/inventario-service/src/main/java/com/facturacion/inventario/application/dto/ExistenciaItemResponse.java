package com.facturacion.inventario.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

/** Existencia de un ítem en una bodega. */
public class ExistenciaItemResponse {

    private UUID bodegaId;

    private String bodegaCodigo;

    private String bodegaNombre;

    private boolean bodegaPrincipal;

    private BigDecimal cantidadDisponible;

    private BigDecimal cantidadReservada;

    public ExistenciaItemResponse() {
    }

    public ExistenciaItemResponse(UUID bodegaId, String bodegaCodigo, String bodegaNombre, boolean bodegaPrincipal, BigDecimal cantidadDisponible, BigDecimal cantidadReservada) {
        this.bodegaId = bodegaId;
        this.bodegaCodigo = bodegaCodigo;
        this.bodegaNombre = bodegaNombre;
        this.bodegaPrincipal = bodegaPrincipal;
        this.cantidadDisponible = cantidadDisponible;
        this.cantidadReservada = cantidadReservada;
    }

    public UUID getBodegaId() {
        return bodegaId;
    }

    public void setBodegaId(UUID bodegaId) {
        this.bodegaId = bodegaId;
    }

    public String getBodegaCodigo() {
        return bodegaCodigo;
    }

    public void setBodegaCodigo(String bodegaCodigo) {
        this.bodegaCodigo = bodegaCodigo;
    }

    public String getBodegaNombre() {
        return bodegaNombre;
    }

    public void setBodegaNombre(String bodegaNombre) {
        this.bodegaNombre = bodegaNombre;
    }

    public boolean isBodegaPrincipal() {
        return bodegaPrincipal;
    }

    public void setBodegaPrincipal(boolean bodegaPrincipal) {
        this.bodegaPrincipal = bodegaPrincipal;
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
}
