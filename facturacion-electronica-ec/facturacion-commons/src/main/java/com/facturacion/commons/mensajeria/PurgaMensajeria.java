package com.facturacion.commons.mensajeria;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Instance;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.quarkus.scheduler.Scheduled;
import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.sqlclient.Pool;
import io.vertx.mutiny.sqlclient.Tuple;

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
 * Nunca toca un evento sin publicar. Todos los servicios con outbox usan las mismas tablas, por eso la purga es de
 * commons; cada uno la enciende con {@code mensajeria.purga.habilitada=true} (identidad no tiene esas tablas). Cada
 * sentencia se confirma sola, fuera de la sesión de Hibernate, y varias réplicas a la vez no se estorban: borrar lo ya
 * borrado no hace nada.
 */
@ApplicationScoped
public class PurgaMensajeria {

    private static final Logger LOG = Logger.getLogger(PurgaMensajeria.class);

    private static final String PURGAR_OUTBOX =
        "DELETE FROM outbox_event WHERE published_at IS NOT NULL AND published_at < $1";
    private static final String PURGAR_INBOX = "DELETE FROM processed_message WHERE processed_at < $1";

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

    private final Instance<Pool> pool;
    private final boolean habilitada;
    private final Duration retencionOutbox;
    private final Duration retencionInbox;

    @Inject
    public PurgaMensajeria(Instance<Pool> pool,
            @ConfigProperty(name = CLAVE_HABILITADA, defaultValue = HABILITADA_POR_DEFECTO) boolean habilitada,
            @ConfigProperty(name = CLAVE_RETENCION_OUTBOX, defaultValue = RETENCION_OUTBOX_POR_DEFECTO) Duration retencionOutbox,
            @ConfigProperty(name = CLAVE_RETENCION_INBOX, defaultValue = RETENCION_INBOX_POR_DEFECTO) Duration retencionInbox) {
        this.pool = pool;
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
        return borrarAnterioresA(PURGAR_OUTBOX, ahora.minus(retencionOutbox))
            .chain(publicados -> borrarAnterioresA(PURGAR_INBOX, ahora.minus(retencionInbox))
                .invoke(procesados -> {
                    if (publicados + procesados > 0) {
                        LogCodificado.info(LOG, CodigoLogComun.MENSAJERIA_PURGADA, null, publicados, procesados);
                    }
                })
                .map(procesados -> publicados + procesados));
    }

    /** Ejecuta un {@code DELETE ... < $1} y devuelve las filas borradas. Aparte para que las pruebas no necesiten base. */
    protected Uni<Long> borrarAnterioresA(String sentencia, Instant limite) {
        OffsetDateTime limiteConZona = limite.atOffset(ZoneOffset.UTC);
        return pool.get().preparedQuery(sentencia).execute(Tuple.of(limiteConZona))
            .map(resultado -> (long) resultado.rowCount());
    }
}
