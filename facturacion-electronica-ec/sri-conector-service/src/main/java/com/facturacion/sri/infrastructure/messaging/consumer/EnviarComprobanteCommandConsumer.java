package com.facturacion.sri.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.sri.application.event.EnviarComprobanteCommand;
import com.facturacion.sri.application.service.SriConectorService;
import com.facturacion.sri.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.sri.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.sri.shared.error.CodigoLog;
import com.facturacion.sri.shared.error.SriError;

/**
 * Arranca el envío al SRI cuando facturacion-orchestrator-service lo pide
 * (después de que firma-electronica-service confirmó la firma). Idempotente
 * gracias al inbox — mismo patrón que el resto de los consumidores de
 * comandos del stack.
 */
@ApplicationScoped
public class EnviarComprobanteCommandConsumer {

    private static final Logger LOG = Logger.getLogger(EnviarComprobanteCommandConsumer.class);

    private final SriConectorService sriConectorService;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;

    @Inject
    public EnviarComprobanteCommandConsumer(SriConectorService sriConectorService,
            MensajeProcesadoRepository mensajeProcesadoRepository) {
        this.sriConectorService = sriConectorService;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
    }

    /**
     * Sin transacción abierta mientras se espera al SRI (puede tardar decenas de segundos y retendría una conexión del
     * pool por comando en vuelo): una lectura corta del inbox, la llamada a Recepción sin base de datos y una
     * transacción corta que guarda el envío, el evento de salida y la marca del inbox juntos.
     */
    @LogFallosMensajeria
    @Incoming("sri-comandos-in")
    public Uni<Void> procesarComando(EnviarComprobanteCommand command) {
        // Un comando sin identificadores no se puede procesar ni dejar rastro en la base: se rechaza con un motivo
        // claro y SmallRye lo envía al DLQ, en vez de fallar con un error de restricción de la base.
        if (command == null || command.eventId() == null || command.comprobanteId() == null) {
            return Uni.createFrom().failure(new ErrorNegocioException(SriError.COMANDO_ENVIO_INVALIDO, command));
        }
        return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(command.eventId()))
            .onItem().transformToUni(processed -> {
                if (Boolean.TRUE.equals(processed)) {
                    LogCodificado.info(LOG, CodigoLog.COMANDO_DUPLICADO_DESCARTADO, "comprobanteId=" + command.comprobanteId(),
                        command.eventId());
                    return Uni.createFrom().voidItem();
                }
                return sriConectorService.enviarARecepcion(command)
                    .onItem().transformToUni(resultado -> Panache.withTransaction(
                        () -> sriConectorService.registrarRecepcion(command, resultado)
                            .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(command.eventId())))))
                    .replaceWithVoid();
            });
    }
}
