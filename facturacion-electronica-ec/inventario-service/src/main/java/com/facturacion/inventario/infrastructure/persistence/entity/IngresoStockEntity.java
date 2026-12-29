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
@Table(name = "ingreso_stock")
public class IngresoStockEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "comprobante_id", nullable = false)
    public UUID comprobanteId;

    @Column(name = "comprobante_origen_id")
    public UUID comprobanteOrigenId;

    @Column(name = "item_id", nullable = false)
    public UUID itemId;

    @Column(name = "bodega_id", nullable = false)
    public UUID bodegaId;

    @Column(nullable = false)
    public BigDecimal cantidad;

    @Column(name = "costo_unitario", nullable = false)
    public BigDecimal costoUnitario;

    @Column(nullable = false)
    public String tipo;

    @Column(nullable = false)
    public String estado;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;
}
