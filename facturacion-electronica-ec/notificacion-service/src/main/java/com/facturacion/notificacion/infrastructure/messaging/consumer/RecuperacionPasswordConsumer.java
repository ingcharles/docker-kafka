package com.facturacion.notificacion.infrastructure.messaging.consumer;

import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.notificacion.application.service.RecuperacionPasswordNotificador;
import com.facturacion.notificacion.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.notificacion.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.notificacion.shared.error.CodigoLog;

/**
 * Atiende {@code facturacion.identidad.recuperacion.v1}: cada mensaje es un correo de recuperación de contraseña por
 * enviar. Idempotente vía inbox por {@code eventId}: un reintento del broker no manda el correo dos veces. El envío es
 * lento (SMTP), así que no mantiene transacción abierta: lectura corta del inbox, envío, y una transacción corta que
 * marca el mensaje como procesado.
 */
@ApplicationScoped
public class RecuperacionPasswordConsumer {

    private static final Logger LOG = Logger.getLogger(RecuperacionPasswordConsumer.class);

    private final RecuperacionPasswordNotificador notificador;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;

    @Inject
    public RecuperacionPasswordConsumer(RecuperacionPasswordNotificador notificador,
            MensajeProcesadoRepository mensajeProcesadoRepository) {
        this.notificador = notificador;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
    }

    @LogFallosMensajeria
    @Incoming("recuperacion-password-in")
    public Uni<Void> procesarMensaje(String contenido) {
        MensajeRecuperacionPassword mensaje = MensajeRecuperacionPassword.parsear(contenido);
        UUID eventId = UUID.fromString(mensaje.eventId());
        return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(eventId))
            .onItem().transformToUni(procesado -> {
                if (Boolean.TRUE.equals(procesado)) {
                    LogCodificado.info(LOG, CodigoLog.EVENTO_DUPLICADO_DESCARTADO, "eventId=" + eventId, eventId);
                    return Uni.createFrom().voidItem();
                }
                return notificador.enviar(mensaje)
                    .chain(() -> Panache.withTransaction(
                        () -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(eventId))))
                    .replaceWithVoid();
            });
    }
}
