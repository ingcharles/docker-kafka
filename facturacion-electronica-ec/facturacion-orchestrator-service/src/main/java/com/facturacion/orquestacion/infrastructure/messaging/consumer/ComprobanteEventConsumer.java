package com.facturacion.orquestacion.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.orquestacion.application.event.ComprobanteEventMessage;
import com.facturacion.orquestacion.application.service.OrquestadorSagaService;

@ApplicationScoped
public class ComprobanteEventConsumer {

    private static final Logger LOG = Logger.getLogger(ComprobanteEventConsumer.class);

    private final OrquestadorSagaService orchestratorService;

    @Inject
    public ComprobanteEventConsumer(OrquestadorSagaService orchestratorService) {
        this.orchestratorService = orchestratorService;
    }

    @LogFallosMensajeria
    @Incoming("comprobante-events-in")
    public Uni<Void> procesarEvento(ComprobanteEventMessage event) {
        return orchestratorService.procesarEventoComprobante(event)
            .invoke(resultado -> resultado.registrar(LOG, "procesarEventoComprobante", event.eventId(), event.comprobanteId()))
            .replaceWithVoid();
    }
}
