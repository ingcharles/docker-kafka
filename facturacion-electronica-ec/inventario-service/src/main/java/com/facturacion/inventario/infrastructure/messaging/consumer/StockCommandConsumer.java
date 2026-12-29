package com.facturacion.inventario.infrastructure.messaging.consumer;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.inventario.application.event.StockCommandMessage;
import com.facturacion.inventario.application.event.StockEventMessage;
import com.facturacion.inventario.application.service.IngresoStockService;
import com.facturacion.inventario.application.service.ReservaStockService;
import com.facturacion.inventario.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.inventario.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.inventario.infrastructure.outbox.OutboxEventEntity;
import com.facturacion.inventario.infrastructure.outbox.OutboxEventRepository;
import com.facturacion.inventario.shared.constant.ConstantesMensajeria;
import com.facturacion.inventario.shared.error.CodigoLog;

/**
 * Aplica los tres comandos que {@code facturacion-orchestrator-service}
 * envía a lo largo del ciclo de vida de un comprobante: RESERVAR (al
 * crearlo), CONFIRMAR (al autorizarse en el SRI) y LIBERAR (al rechazarse o
 * cancelarse). Idempotente gracias al inbox.
 */
@ApplicationScoped
public class StockCommandConsumer {

    private static final Logger LOG = Logger.getLogger(StockCommandConsumer.class);

    private final ReservaStockService reservaStockService;
    private final IngresoStockService ingresoStockService;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;
    private final OutboxEventRepository outboxRepository;
    private final ObjectMapper objectMapper;

    @Inject
    public StockCommandConsumer(ReservaStockService reservaStockService, IngresoStockService ingresoStockService,
            MensajeProcesadoRepository mensajeProcesadoRepository, OutboxEventRepository outboxRepository,
            ObjectMapper objectMapper) {
        this.reservaStockService = reservaStockService;
        this.ingresoStockService = ingresoStockService;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
        this.outboxRepository = outboxRepository;
        this.objectMapper = objectMapper;
    }

    @LogFallosMensajeria
    @Incoming("inventario-comandos-in")
    @WithTransaction
    public Uni<Void> procesarComando(StockCommandMessage command) {
        return mensajeProcesadoRepository.esMensajeProcesado(command.eventId())
            .onItem().transformToUni(processed -> {
                if (Boolean.TRUE.equals(processed)) {
                    LogCodificado.info(LOG, CodigoLog.COMANDO_DUPLICADO_DESCARTADO, "comprobanteId=" + command.comprobanteId(),
                        command.eventId());
                    return Uni.createFrom().voidItem();
                }
                return aplicar(command)
                    .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(command.eventId())))
                    .replaceWithVoid();
            });
    }

    private Uni<Void> aplicar(StockCommandMessage command) {
        return switch (command.tipoComando()) {
            case ConstantesMensajeria.COMANDO_RESERVAR -> reservaStockService
                .reservarTodos(command.comprobanteId(), command.empresaRuc(), command.items())
                .onItem().invoke(resultado -> {
                    if (!resultado.exitoso()) {
                        LogCodificado.warn(LOG, CodigoLog.STOCK_NO_DISPONIBLE, "comprobanteId=" + command.comprobanteId(),
                            resultado.itemsInsuficientes().size());
                    }
                })
                .onItem().transformToUni(resultado -> registrarEvento(command.comprobanteId(),
                    resultado.exitoso()
                        ? ConstantesMensajeria.EVENT_TYPE_STOCK_RESERVADO
                        : ConstantesMensajeria.EVENT_TYPE_STOCK_NO_DISPONIBLE,
                    resultado.itemsInsuficientes()));
            case ConstantesMensajeria.COMANDO_CONFIRMAR -> reservaStockService
                .confirmarTodos(command.comprobanteId(), command.numeroDocumento())
                .chain(() -> registrarEvento(command.comprobanteId(),
                    ConstantesMensajeria.EVENT_TYPE_STOCK_CONFIRMADO, List.of()));
            case ConstantesMensajeria.COMANDO_LIBERAR -> reservaStockService
                .liberarTodos(command.comprobanteId())
                .chain(() -> registrarEvento(command.comprobanteId(),
                    ConstantesMensajeria.EVENT_TYPE_STOCK_LIBERADO, List.of()));
            case ConstantesMensajeria.COMANDO_DEVOLVER -> ingresoStockService.devolver(command.comprobanteId(),
                command.comprobanteOrigenId(), command.items(), command.numeroDocumento());
            case ConstantesMensajeria.COMANDO_INGRESAR -> ingresoStockService.ingresarCompra(command.comprobanteId(),
                command.empresaRuc(), command.items(), command.numeroDocumento());
            case ConstantesMensajeria.COMANDO_REVERSAR -> ingresoStockService.reversar(command.comprobanteId(),
                command.numeroDocumento());
            default -> {
                LogCodificado.warn(LOG, CodigoLog.COMANDO_STOCK_DESCONOCIDO, "comprobanteId=" + command.comprobanteId(), command.tipoComando());
                yield Uni.createFrom().voidItem();
            }
        };
    }

    private Uni<Void> registrarEvento(UUID comprobanteId, String eventType, List<UUID> itemsInsuficientes) {
        StockEventMessage mensaje = new StockEventMessage(UUID.randomUUID(), comprobanteId, eventType,
            itemsInsuficientes, Instant.now());
        OutboxEventEntity evento = OutboxEventEntity.of(comprobanteId, eventType,
            ConstantesMensajeria.INVENTARIO_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
        return outboxRepository.persist(evento).replaceWithVoid();
    }
}
