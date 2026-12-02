package com.facturacion.orquestacion.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.orquestacion.application.event.StockEventMessage;
import com.facturacion.orquestacion.application.service.OrquestadorSagaService;

/** Respuestas de inventario-service a los comandos de stock (reservado, no disponible, confirmado, liberado). */
@ApplicationScoped
public class StockEventConsumer {

    private static final Logger LOG = Logger.getLogger(StockEventConsumer.class);

    private final OrquestadorSagaService orchestratorService;

    @Inject
    public StockEventConsumer(OrquestadorSagaService orchestratorService) {
        this.orchestratorService = orchestratorService;
    }

    @LogFallosMensajeria
    @Incoming("inventario-events-in")
    public Uni<Void> procesarEvento(StockEventMessage event) {
        return orchestratorService.procesarEventoStock(event)
            .invoke(resultado -> resultado.registrar(LOG, "procesarEventoStock", event.eventId(), event.comprobanteId()))
            .replaceWithVoid();
    }
}
