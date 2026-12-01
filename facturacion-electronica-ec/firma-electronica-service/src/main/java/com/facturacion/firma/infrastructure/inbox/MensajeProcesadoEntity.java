package com.facturacion.firma.infrastructure.inbox;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/**
 * Registro de idempotencia para los comandos de firma consumidos desde
 * Kafka. {@code messageId} es el {@code eventId} del mensaje.
 */
@Entity
@Table(name = "processed_message")
public class MensajeProcesadoEntity extends PanacheEntityBase {

    @Id
    @Column(name = "message_id")
    public UUID messageId;

    @Column(name = "processed_at", nullable = false)
    public Instant processedAt;

    public static MensajeProcesadoEntity of(UUID messageId) {
        MensajeProcesadoEntity entity = new MensajeProcesadoEntity();
        entity.messageId = messageId;
        entity.processedAt = Instant.now();
        return entity;
    }
}
