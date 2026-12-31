package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "consumo_suscripcion")
public class ConsumoSuscripcionEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "suscripcion_id", nullable = false)
    public UUID suscripcionId;

    @Column(name = "comprobante_id", nullable = false, unique = true)
    public UUID comprobanteId;

    @Column(name = "consumido_en", nullable = false)
    public Instant consumidoEn;

    @Column(name = "devuelto_en")
    public Instant devueltoEn;
}
