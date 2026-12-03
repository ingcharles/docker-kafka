package com.facturacion.comprobantes.infrastructure.messaging.consumer;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.interceptor.LogFallosMensajeria;
import com.facturacion.comprobantes.application.event.ActualizarComprobanteCommand;
import com.facturacion.comprobantes.application.service.ActualizacionComprobanteService;
import com.facturacion.comprobantes.infrastructure.inbox.MensajeProcesadoEntity;
import com.facturacion.comprobantes.infrastructure.inbox.MensajeProcesadoRepository;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Aplica las transiciones de estado que manda facturacion-orchestrator-service
 * a medida que avanza la saga (firmado, autorizado, etc.). Idempotente
 * gracias al inbox — mismo patrón que el resto de los consumidores de
 * comandos del stack.
 */
@ApplicationScoped
public class ActualizarComprobanteCommandConsumer {

    private static final Logger LOG = Logger.getLogger(ActualizarComprobanteCommandConsumer.class);

    private final ActualizacionComprobanteService actualizacionService;
    private final MensajeProcesadoRepository mensajeProcesadoRepository;

    @Inject
    public ActualizarComprobanteCommandConsumer(ActualizacionComprobanteService actualizacionService,
            MensajeProcesadoRepository mensajeProcesadoRepository) {
        this.actualizacionService = actualizacionService;
        this.mensajeProcesadoRepository = mensajeProcesadoRepository;
    }

    @LogFallosMensajeria
    @Incoming("comprobante-comandos-in")
    public Uni<Void> procesarComando(ActualizarComprobanteCommand command) {
        return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(command.eventId()))
            .onItem().transformToUni(processed -> {
                if (Boolean.TRUE.equals(processed)) {
                    LogCodificado.info(LOG, CodigoLog.COMANDO_DUPLICADO_DESCARTADO, "comprobanteId=" + command.comprobanteId(),
                        command.eventId());
                    return Uni.createFrom().voidItem();
                }
                return aplicar(command);
            });
    }

    /**
     * Lectura corta, PDF sin conexión y transacción corta con el resultado y el inbox (nunca se retiene una conexión
     * mientras se genera el RIDE). La transacción vuelve a leer el comprobante y comprueba su estado, así que un comando
     * repetido o atrasado no pisa nada aunque haya pasado tiempo desde la lectura.
     */
    private Uni<Void> aplicar(ActualizarComprobanteCommand command) {
        return Panache.withSession(() -> actualizacionService.leerDatosDelRide(command))
            .onItem().transformToUni(actualizacionService::generarRide)
            .onItem().transformToUni(ride -> Panache.withTransaction(() -> actualizacionService.aplicarComando(command, ride)
                .invoke(resultado -> LogCodificado.info(LOG, CodigoLog.COMANDO_APLICADO, "comprobanteId=" + command.comprobanteId(),
                    command.tipoComando(), command.eventId(), resultado))
                .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(command.eventId())))))
            .replaceWithVoid();
    }
}
