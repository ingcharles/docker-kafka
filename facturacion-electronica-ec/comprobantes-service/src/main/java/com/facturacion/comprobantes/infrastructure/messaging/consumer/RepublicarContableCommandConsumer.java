package com.facturacion.comprobantes.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.comprobantes.application.event.RepublicarContableCommand;
import com.facturacion.comprobantes.application.service.RepublicacionContableService;
import com.facturacion.comprobantes.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.comprobantes.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Consume {@code facturacion.comprobante.contable.comandos.v1}: el comando {@code REPUBLICAR_CONTABLE} que manda
 * contabilidad-service. Idempotente por el inbox: un comando repetido (misma entrega) no vuelve a publicar. La publicación
 * y la marca del inbox van en una sola transacción. Un comando que no se puede atender (incompleto o demasiado grande) es
 * un fallo de negocio, no de Kafka: se registra, se marca como procesado y no va a la DLQ.
 */
@ApplicationScoped
public class RepublicarContableCommandConsumer {

    private static final Logger LOG = Logger.getLogger(RepublicarContableCommandConsumer.class);

    private final RepublicacionContableService republicacion;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;

    @Inject
    public RepublicarContableCommandConsumer(RepublicacionContableService republicacion,
            MensajeProcesadoRepository mensajeProcesadoRepository) {
        this.republicacion = republicacion;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
    }

    @LogFallosMensajeria
    @Incoming("comprobante-contable-comandos-in")
    public Uni<Void> procesarComando(RepublicarContableCommand comando) {
        return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(comando.eventId()))
            .onItem().transformToUni(procesado -> {
                if (Boolean.TRUE.equals(procesado)) {
                    LogCodificado.info(LOG, CodigoLog.COMANDO_DUPLICADO_DESCARTADO, null, comando.tipoComando());
                    return Uni.createFrom().voidItem();
                }
                return Panache.withTransaction(() -> republicacion.republicar(comando)
                    .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(comando.eventId()))))
                    .replaceWithVoid();
            });
    }
}
