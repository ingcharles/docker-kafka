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
@Table(name = "bodega")
public class BodegaEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "ruc", nullable = false)
    public String ruc;

    @Column(name = "codigo", nullable = false)
    public String codigo;

    @Column(name = "nombre", nullable = false)
    public String nombre;

    @Column(name = "direccion")
    public String direccion;

    @Column(name = "es_principal", nullable = false)
    public boolean esPrincipal;

    @Column(name = "activa", nullable = false)
    public boolean activa;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
