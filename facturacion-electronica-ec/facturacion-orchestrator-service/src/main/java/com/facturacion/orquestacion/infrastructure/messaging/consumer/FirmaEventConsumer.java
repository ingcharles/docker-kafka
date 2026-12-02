package com.facturacion.orquestacion.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.orquestacion.application.event.ComprobanteFirmadoEventMessage;
import com.facturacion.orquestacion.application.service.OrquestadorSagaService;

@ApplicationScoped
public class FirmaEventConsumer {

    private static final Logger LOG = Logger.getLogger(FirmaEventConsumer.class);

    private final OrquestadorSagaService orchestratorService;

    @Inject
    public FirmaEventConsumer(OrquestadorSagaService orchestratorService) {
        this.orchestratorService = orchestratorService;
    }

    @LogFallosMensajeria
    @Incoming("firma-events-in")
    public Uni<Void> procesarEvento(ComprobanteFirmadoEventMessage event) {
        return orchestratorService.procesarEventoFirma(event)
            .invoke(resultado -> resultado.registrar(LOG, "procesarEventoFirma", event.eventId(), event.comprobanteId()))
            .replaceWithVoid();
    }
}
