package com.facturacion.inventario.application.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

/** Traspaso de un ítem entre dos bodegas de la misma empresa. */
public class RegistrarTraspasoRequest {

    @NotNull
    private UUID bodegaOrigenId;

    @NotNull
    private UUID bodegaDestinoId;

    @NotNull
    @DecimalMin(value = "0.0001")
    private BigDecimal cantidad;

    @Size(max = 300)
    private String motivo;

    public RegistrarTraspasoRequest() {
    }

    public RegistrarTraspasoRequest(UUID bodegaOrigenId, UUID bodegaDestinoId, BigDecimal cantidad, String motivo) {
        this.bodegaOrigenId = bodegaOrigenId;
        this.bodegaDestinoId = bodegaDestinoId;
        this.cantidad = cantidad;
        this.motivo = motivo;
    }

    public UUID getBodegaOrigenId() {
        return bodegaOrigenId;
    }

    public void setBodegaOrigenId(UUID bodegaOrigenId) {
        this.bodegaOrigenId = bodegaOrigenId;
    }

    public UUID getBodegaDestinoId() {
        return bodegaDestinoId;
    }

    public void setBodegaDestinoId(UUID bodegaDestinoId) {
        this.bodegaDestinoId = bodegaDestinoId;
    }

    public BigDecimal getCantidad() {
        return cantidad;
    }

    public void setCantidad(BigDecimal cantidad) {
        this.cantidad = cantidad;
    }

    public String getMotivo() {
        return motivo;
    }

    public void setMotivo(String motivo) {
        this.motivo = motivo;
    }
}
