package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "pago_suscripcion")
public class PagoSuscripcionEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "suscripcion_id", nullable = false)
    public UUID suscripcionId;

    @Column(name = "forma_pago", nullable = false)
    public String formaPago;

    @Column(nullable = false)
    public BigDecimal valor;

    @Column(name = "valor_retenido", nullable = false)
    public BigDecimal valorRetenido;

    @Column
    public String referencia;

    @Column(name = "pagado_en", nullable = false)
    public LocalDate pagadoEn;

    @Column(name = "registrado_por")
    public UUID registradoPor;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;
}
