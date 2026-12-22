package com.facturacion.orquestacion.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Contador de una ventana de tiempo por clave ({@code limite_uso}); lo maneja {@code ContadorDeUsoPanache}. */
@Entity
@Table(name = "limite_uso")
public class LimiteUsoEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String clave;

    @Column(name = "inicio_ventana", nullable = false)
    public Instant inicioVentana;

    @Column(nullable = false)
    public int usos;
}
