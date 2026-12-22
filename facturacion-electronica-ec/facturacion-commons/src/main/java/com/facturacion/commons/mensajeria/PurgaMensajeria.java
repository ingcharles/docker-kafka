package com.facturacion.commons.mensajeria;

import java.time.Duration;
import java.time.Instant;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Instance;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.quarkus.scheduler.Scheduled;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.CodigoLogComun;
import com.facturacion.commons.error.LogCodificado;

/**
 * Borra de cada servicio la mensajería que ya cumplió su función, para que {@code outbox_event} y
 * {@code processed_message} no crezcan sin límite:
 * <ul>
 *   <li>los eventos del outbox ya publicados a Kafka, pasado {@code mensajeria.purga.retencion-outbox} (7 días);</li>
 *   <li>los mensajes del inbox, pasado {@code mensajeria.purga.retencion-inbox} (30 días). Debe ser igual o mayor que
 *   lo que Kafka conserva un mensaje (las DLQ se conservan 30 días): si un mensaje se vuelve a entregar después de
 *   purgada su marca, se procesaría dos veces.</li>
 * </ul>
 * Nunca toca un evento sin publicar. La purga es de commons y cada servicio pone su
 * {@link LimpiezaDeMensajeria} sobre sus tablas; cada uno la enciende con {@code mensajeria.purga.habilitada=true} (identidad no tiene esas tablas). Cada
 * borrado se confirma solo y varias réplicas a la vez no se estorban: borrar lo ya
 * borrado no hace nada.
 */
@ApplicationScoped
public class PurgaMensajeria {

    private static final Logger LOG = Logger.getLogger(PurgaMensajeria.class);

    /** Claves de configuración. */
    public static final String CLAVE_HABILITADA = "mensajeria.purga.habilitada";
    public static final String CLAVE_RETENCION_OUTBOX = "mensajeria.purga.retencion-outbox";
    public static final String CLAVE_RETENCION_INBOX = "mensajeria.purga.retencion-inbox";

    /** Valores por defecto de la configuración (las anotaciones necesitan constantes). */
    public static final String HABILITADA_POR_DEFECTO = "false";
    public static final String RETENCION_OUTBOX_POR_DEFECTO = "P7D";
    public static final String RETENCION_INBOX_POR_DEFECTO = "P30D";
    public static final String PERIODICIDAD = "${mensajeria.purga.cada:1h}";
    public static final String INICIO_DIFERIDO = "${outbox.relay.inicio-diferido:15s}";

    private final Instance<LimpiezaDeMensajeria> limpieza;
    private final boolean habilitada;
    private final Duration retencionOutbox;
    private final Duration retencionInbox;

    @Inject
    public PurgaMensajeria(Instance<LimpiezaDeMensajeria> limpieza,
            @ConfigProperty(name = CLAVE_HABILITADA, defaultValue = HABILITADA_POR_DEFECTO) boolean habilitada,
            @ConfigProperty(name = CLAVE_RETENCION_OUTBOX, defaultValue = RETENCION_OUTBOX_POR_DEFECTO) Duration retencionOutbox,
            @ConfigProperty(name = CLAVE_RETENCION_INBOX, defaultValue = RETENCION_INBOX_POR_DEFECTO) Duration retencionInbox) {
        this.limpieza = limpieza;
        this.habilitada = habilitada;
        this.retencionOutbox = retencionOutbox;
        this.retencionInbox = retencionInbox;
    }

    @Scheduled(every = PERIODICIDAD, delayed = INICIO_DIFERIDO,
        concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    public Uni<Void> purgarPeriodicamente() {
        if (!habilitada) {
            return Uni.createFrom().voidItem();
        }
        return purgarAnterioresA(Instant.now())
            .onFailure().invoke(falla -> LogCodificado.error(LOG, falla, CodigoLogComun.FALLO_INTERNO, null,
                PurgaMensajeria.class.getSimpleName(), falla.getClass().getSimpleName()))
            .onFailure().recoverWithNull()
            .replaceWithVoid();
    }

    /**
     * Borra lo publicado y lo procesado hace más que su plazo de retención respecto de {@code ahora}; devuelve cuántas
     * filas borró en total. Registra el resultado solo si borró algo.
     */
    public Uni<Long> purgarAnterioresA(Instant ahora) {
        return borrarPublicadosAnterioresA(ahora.minus(retencionOutbox))
            .chain(publicados -> borrarProcesadosAnterioresA(ahora.minus(retencionInbox))
                .invoke(procesados -> {
                    if (publicados + procesados > 0) {
                        LogCodificado.info(LOG, CodigoLogComun.MENSAJERIA_PURGADA, null, publicados, procesados);
                    }
                })
                .map(procesados -> publicados + procesados));
    }

    /** Aparte para que las pruebas no necesiten base de datos. */
    protected Uni<Long> borrarPublicadosAnterioresA(Instant limite) {
        return limpieza.get().borrarPublicadosAnterioresA(limite);
    }

    protected Uni<Long> borrarProcesadosAnterioresA(Instant limite) {
        return limpieza.get().borrarProcesadosAnterioresA(limite);
    }
}
