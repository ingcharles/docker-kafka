package com.facturacion.orquestacion.infrastructure.messaging.producer;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.eclipse.microprofile.reactive.messaging.Message;
import org.eclipse.microprofile.reactive.messaging.Metadata;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.quarkus.scheduler.Scheduled;
import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;
import io.smallrye.reactive.messaging.kafka.api.OutgoingKafkaRecordMetadata;
import io.vertx.core.Context;
import io.vertx.core.Vertx;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.orquestacion.infrastructure.outbox.OutboxEventEntity;
import com.facturacion.orquestacion.infrastructure.outbox.OutboxEventRepository;
import com.facturacion.orquestacion.shared.constant.ConstantesMensajeria;
import com.facturacion.orquestacion.shared.error.CodigoError;

/**
 * A diferencia del relay de outbox de los demás servicios del stack (atado
 * a un único tópico fijo), este enruta cada fila hacia uno de tres tópicos
 * de comando distintos según {@code outbox_event.topic} — el orquestador es
 * el único participante que emite hacia más de un destino (mismo patrón que
 * {@code OutboxRelay} de inventario-service para sus dos tópicos). "delayed"
 * evita la carrera de arranque con los emitters de Reactive Messaging —
 * acá hace más falta que en otros servicios: son 3 canales salientes más 4 entrantes.
 */
@ApplicationScoped
public class OrquestacionCommandRelay {

    private static final Logger LOG = Logger.getLogger(OrquestacionCommandRelay.class);

    @ConfigProperty(name = "outbox.relay.timeout-ack")
    Duration timeoutAck;
    private static final int BATCH_SIZE = 20;

    @Inject
    OutboxEventRepository outboxRepository;

    @Inject
    @Channel("comprobante-commands-out")
    Emitter<String> comprobanteCommandsEmitter;

    @Inject
    @Channel("firma-commands-out")
    Emitter<String> firmaCommandsEmitter;

    @Inject
    @Channel("sri-commands-out")
    Emitter<String> sriCommandsEmitter;

    @Inject
    @Channel("inventario-commands-out")
    Emitter<String> inventarioCommandsEmitter;

    private Map<String, Emitter<String>> emittersByTopic;

    @PostConstruct
    void inicializar() {
        emittersByTopic = Map.of(
            ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, comprobanteCommandsEmitter,
            ConstantesMensajeria.FIRMA_COMMANDS_TOPIC, firmaCommandsEmitter,
            ConstantesMensajeria.SRI_COMMANDS_TOPIC, sriCommandsEmitter,
            ConstantesMensajeria.INVENTARIO_COMMANDS_TOPIC, inventarioCommandsEmitter);
    }

    @Scheduled(every = "1s", delayed = "${outbox.relay.inicio-diferido}", concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    @WithTransaction
    public Uni<Void> publicarEventosPendientes() {
        Set<UUID> agregadosConFallo = new HashSet<>();
        return outboxRepository.obtenerLotePendienteDePublicar(BATCH_SIZE)
            .onItem().transformToMulti(batch -> Multi.createFrom().iterable(batch))
            .onItem().transformToUniAndConcatenate(evento -> publicar(evento, agregadosConFallo))
            .collect().last()
            .replaceWithVoid();
    }

    /**
     * Un agregado cuyo evento falló no publica los siguientes de este lote: así Kafka no recibe un evento posterior antes
     * que el que falló, que se reintenta en el siguiente ciclo.
     */
    private Uni<OutboxEventEntity> publicar(OutboxEventEntity event, Set<UUID> agregadosConFallo) {
        if (agregadosConFallo.contains(event.aggregateId)) {
            return Uni.createFrom().item(event);
        }
        Emitter<String> emitter = emittersByTopic.get(event.topic);
        if (emitter == null) {
            LogCodificado.error(LOG, CodigoError.OUTBOX_SIN_EMISOR, "eventoId=" + event.id + ", topico=" + event.topic);
            return Uni.createFrom().item(event);
        }

        Context callingContext = Vertx.currentContext();
        CompletableFuture<Void> delivered = new CompletableFuture<>();
        Message<String> message = Message.of(event.payload,
                Metadata.of(OutgoingKafkaRecordMetadata.<String>builder()
                    .withKey(event.aggregateId.toString())
                    .build()))
            .withAck(() -> {
                delivered.complete(null);
                return CompletableFuture.completedFuture(null);
            })
            .withNack(reason -> {
                delivered.completeExceptionally(reason);
                return CompletableFuture.completedFuture(null);
            });
        emitter.send(message);

        return Uni.createFrom().completionStage((CompletionStage<Void>) delivered)
            // Sin ack en outbox.relay.timeout-ack (broker caído): se suelta la transacción y sus locks en vez de colgar el relay; se reintenta en el siguiente tick.
            .ifNoItem().after(timeoutAck).fail()
            .emitOn(runnable -> callingContext.runOnContext(ignored -> runnable.run()))
            .onItem().invoke(() -> event.publishedAt = Instant.now())
            .replaceWith(event)
            .onFailure().invoke(failure -> LogCodificado.error(LOG, failure, CodigoError.OUTBOX_PUBLICACION_FALLIDA,
                "eventoId=" + event.id + ", topico=" + event.topic))
            .onFailure().invoke(failure -> agregadosConFallo.add(event.aggregateId))
            .onFailure().recoverWithItem(event);
    }
}
