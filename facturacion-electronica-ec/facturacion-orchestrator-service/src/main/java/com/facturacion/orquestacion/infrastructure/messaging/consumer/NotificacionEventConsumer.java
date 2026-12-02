package com.facturacion.orquestacion.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.orquestacion.application.event.NotificacionResultadoEventMessage;
import com.facturacion.orquestacion.application.service.OrquestadorSagaService;

@ApplicationScoped
public class NotificacionEventConsumer {

    private static final Logger LOG = Logger.getLogger(NotificacionEventConsumer.class);

    private final OrquestadorSagaService orchestratorService;

    @Inject
    public NotificacionEventConsumer(OrquestadorSagaService orchestratorService) {
        this.orchestratorService = orchestratorService;
    }

    @LogFallosMensajeria
    @Incoming("notificacion-events-in")
    public Uni<Void> procesarEvento(NotificacionResultadoEventMessage event) {
        return orchestratorService.procesarEventoNotificacion(event)
            .invoke(resultado -> resultado.registrar(LOG, "procesarEventoNotificacion", event.eventId(), event.comprobanteId()))
            .replaceWithVoid();
    }
}
