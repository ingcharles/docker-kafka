package com.facturacion.commons.limite;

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
 * Borra de {@code limite_uso} los contadores cuya ventana ya venció. Ninguna ventana dura más de un día (el CHECK de
 * {@code limite_configuracion.ventana_segundos} llega a 86400), así que una fila que empezó hace más de un día ya no
 * cuenta: la próxima vez que se use su clave arranca de cero igual. Sin esta purga la tabla guarda una fila por cada
 * usuario y empresa que alguna vez usó una operación limitada. Cada servicio con límites la enciende con
 * {@code limites.purga.habilitada=true}; varias réplicas a la vez no se estorban.
 */
@ApplicationScoped
public class PurgaLimites {

    private static final Logger LOG = Logger.getLogger(PurgaLimites.class);

    /** La ventana más larga que admite {@code limite_configuracion}. */
    public static final Duration VENTANA_MAXIMA = Duration.ofDays(1);

    static final String PURGAR = "DELETE FROM limite_uso WHERE inicio_ventana < $1";

    public static final String CLAVE_HABILITADA = "limites.purga.habilitada";
    public static final String HABILITADA_POR_DEFECTO = "false";
    public static final String PERIODICIDAD = "${limites.purga.cada:1h}";
    public static final String INICIO_DIFERIDO = "${limites.purga.inicio-diferido:30s}";

    private final Instance<Pool> pool;
    private final boolean habilitada;

    @Inject
    public PurgaLimites(Instance<Pool> pool,
            @ConfigProperty(name = CLAVE_HABILITADA, defaultValue = HABILITADA_POR_DEFECTO) boolean habilitada) {
        this.pool = pool;
        this.habilitada = habilitada;
    }

    @Scheduled(every = PERIODICIDAD, delayed = INICIO_DIFERIDO,
        concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    public Uni<Void> purgarPeriodicamente() {
        if (!habilitada) {
            return Uni.createFrom().voidItem();
        }
        return purgarVencidosA(Instant.now())
            .onFailure().invoke(falla -> LogCodificado.error(LOG, falla, CodigoLogComun.FALLO_INTERNO, null,
                PurgaLimites.class.getSimpleName(), falla.getClass().getSimpleName()))
            .onFailure().recoverWithNull()
            .replaceWithVoid();
    }

    /** Borra los contadores que empezaron antes de {@code ahora} menos la ventana máxima; devuelve cuántos borró. */
    public Uni<Long> purgarVencidosA(Instant ahora) {
        return borrarAnterioresA(ahora.minus(VENTANA_MAXIMA))
            .invoke(borrados -> {
                if (borrados > 0) {
                    LogCodificado.info(LOG, CodigoLogComun.LIMITES_PURGADOS, null, borrados);
                }
            });
    }

    /** Aparte para que las pruebas no necesiten base de datos. */
    protected Uni<Long> borrarAnterioresA(Instant limite) {
        OffsetDateTime limiteConZona = limite.atOffset(ZoneOffset.UTC);
        return pool.get().preparedQuery(PURGAR).execute(Tuple.of(limiteConZona))
            .map(resultado -> (long) resultado.rowCount());
    }
}
