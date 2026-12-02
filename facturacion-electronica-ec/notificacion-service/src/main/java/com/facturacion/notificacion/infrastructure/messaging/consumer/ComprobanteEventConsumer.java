package com.facturacion.notificacion.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.notificacion.application.event.ComprobanteEventMessage;
import com.facturacion.notificacion.application.service.NotificacionService;
import com.facturacion.notificacion.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.notificacion.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.notificacion.shared.constant.ConstantesMensajeria;
import com.facturacion.notificacion.shared.error.CodigoLog;

/**
 * {@code facturacion.comprobante.eventos.v1} lleva más de un tipo de
 * evento — este consumidor descarta silenciosamente cualquiera que no sea
 * {@code ComprobanteAutorizado} (hoy: {@code ComprobanteCreado}), y dentro
 * de ese tipo, los que no traigan {@code compradorCorreo} (comprobantes-service
 * ya filtra eso antes de publicar, pero se revalida acá por si acaso).
 * Idempotente vía inbox — mismo patrón que el resto del stack.
 */
@ApplicationScoped
public class ComprobanteEventConsumer {

    private static final Logger LOG = Logger.getLogger(ComprobanteEventConsumer.class);

    private final NotificacionService notificacionService;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;

    @Inject
    public ComprobanteEventConsumer(NotificacionService notificacionService,
            MensajeProcesadoRepository mensajeProcesadoRepository) {
        this.notificacionService = notificacionService;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
    }

    @LogFallosMensajeria
    @Incoming("comprobante-events-in")
    public Uni<Void> procesarEvento(ComprobanteEventMessage evento) {
        if (!ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_AUTORIZADO.equals(evento.eventType())) {
            return Uni.createFrom().voidItem();
        }
        if (evento.compradorCorreo() == null || evento.compradorCorreo().isBlank()) {
            LogCodificado.warn(LOG, CodigoLog.SIN_CORREO_RECEPTOR, "comprobanteId=" + evento.comprobanteId());
            return Uni.createFrom().voidItem();
        }
        // Sin transacción abierta mientras se envía el correo (SMTP, segundos): una lectura corta del inbox, el envío y,
        // al final, una transacción corta con el resultado y la marca del inbox.
        return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(evento.eventId()))
            .onItem().transformToUni(processed -> {
                if (Boolean.TRUE.equals(processed)) {
                    LogCodificado.info(LOG, CodigoLog.EVENTO_DUPLICADO_DESCARTADO, "comprobanteId=" + evento.comprobanteId(),
                        evento.eventId());
                    return Uni.createFrom().voidItem();
                }
                return notificacionService.enviarCorreo(evento)
                    .onItem().transformToUni(motivoError -> Panache.withTransaction(
                        () -> notificacionService.guardarResultado(evento, motivoError)
                            .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(evento.eventId())))))
                    .replaceWithVoid();
            });
    }
}
