package com.facturacion.identidad.infrastructure.messaging.producer;

import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.eclipse.microprofile.reactive.messaging.Message;
import org.eclipse.microprofile.reactive.messaging.Metadata;

import io.smallrye.mutiny.Uni;
import io.smallrye.reactive.messaging.kafka.api.OutgoingKafkaRecordMetadata;
import io.vertx.core.Context;
import io.vertx.core.Vertx;

import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.identidad.domain.port.RecuperacionPasswordPublicador;

/**
 * Publica en {@code facturacion.identidad.recuperacion.v1} con el eventId como clave. Espera la confirmación del broker
 * y, si no llega, falla: la transacción de la solicitud se revierte y el usuario puede volver a pedir el correo.
 */
@ApplicationScoped
public class KafkaRecuperacionPasswordPublicador implements RecuperacionPasswordPublicador {

    private final Emitter<String> emisor;
    private final Duration esperaMaxima;

    @Inject
    public KafkaRecuperacionPasswordPublicador(@Channel("recuperacion-password-out") Emitter<String> emisor,
            @ConfigProperty(name = "identidad.recuperacion.timeout-ack") Duration esperaMaxima) {
        this.emisor = emisor;
        this.esperaMaxima = esperaMaxima;
    }

    @Override
    public Uni<Void> publicar(MensajeRecuperacionPassword mensaje) {
        // El ack llega en un hilo del productor de Kafka: se vuelve al contexto de Vert.x donde se abrió la transacción.
        Context contexto = Vertx.currentContext();
        CompletableFuture<Void> confirmado = new CompletableFuture<>();
        Metadata metadata = Metadata.of(OutgoingKafkaRecordMetadata.<String>builder().withKey(mensaje.eventId()).build());
        emisor.send(Message.of(mensaje.serializar(), metadata,
            () -> {
                confirmado.complete(null);
                return CompletableFuture.<Void>completedFuture(null);
            },
            causa -> {
                confirmado.completeExceptionally(causa);
                return CompletableFuture.<Void>completedFuture(null);
            }));
        Uni<Void> confirmacion = Uni.createFrom().completionStage((CompletionStage<Void>) confirmado)
            .ifNoItem().after(esperaMaxima).fail();
        return contexto == null ? confirmacion : confirmacion.emitOn(tarea -> contexto.runOnContext(ignorado -> tarea.run()));
    }
}
