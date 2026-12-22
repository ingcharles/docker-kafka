package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.time.Duration;
import java.time.Instant;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.hibernate.reactive.mutiny.Mutiny;

import io.smallrye.mutiny.Uni;
import io.vertx.pgclient.PgException;

import com.facturacion.commons.limite.ContadorDeUso;
import com.facturacion.commons.limite.Uso;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.comprobantes.infrastructure.persistence.entity.LimiteUsoEntity;

/**
 * Contador de ventana fija sobre {@code limite_uso}. Cada llamada abre su propia sesión y transacción (no la de la
 * operación de negocio): lo consumido queda aunque esa operación falle o haga rollback. El {@code UPDATE} suma o
 * reinicia la ventana en una sola sentencia, así que dos réplicas no pierden usos; si la clave aún no existe se crea, y
 * si otra réplica la creó a la vez se repite el {@code UPDATE}.
 */
@ApplicationScoped
public class ContadorDeUsoPanache implements ContadorDeUso {

    private static final String SUMAR = """
        update LimiteUsoEntity l set
            l.usos = case when l.inicioVentana <= :vencimiento then 1 else l.usos + 1 end,
            l.inicioVentana = case when l.inicioVentana <= :vencimiento then :ahora else l.inicioVentana end
        where l.clave = :clave
        """;
    private static final String LEER = "select l from LimiteUsoEntity l where l.clave = :clave";
    private static final String REINICIAR =
        "delete from LimiteUsoEntity l where l.clave = :clave or l.inicioVentana < :vencida";
    private static final String PURGAR = "delete from LimiteUsoEntity l where l.inicioVentana < :limite";

    private static final String PARAMETRO_CLAVE = "clave";
    private static final String PARAMETRO_VENCIMIENTO = "vencimiento";
    private static final String PARAMETRO_AHORA = "ahora";
    private static final String PARAMETRO_VENCIDA = "vencida";
    private static final String PARAMETRO_LIMITE = "limite";

    /** SQLSTATE de Postgres para una clave repetida. */
    private static final String SQLSTATE_UNICO = "23505";
    private static final int REINTENTOS_POR_CLAVE_REPETIDA = 1;
    private static final int PRIMER_USO = 1;
    private static final long SIN_SEGUNDOS = 0L;
    private static final long UN_SEGUNDO = 1L;

    /** Ninguna ventana dura más de un día: una fila más vieja ya no cuenta. */
    private static final Duration VIGENCIA_MAXIMA = Duration.ofDays(1);

    private final Mutiny.SessionFactory fabrica;

    @Inject
    public ContadorDeUsoPanache(Mutiny.SessionFactory fabrica) {
        this.fabrica = fabrica;
    }

    @Override
    public Uni<Uso> consumir(String clave, Duration ventana) {
        return fabrica.withTransaction(sesion -> sumarUno(sesion, clave, ventana))
            .onFailure(ContadorDeUsoPanache::esClaveRepetida).retry().atMost(REINTENTOS_POR_CLAVE_REPETIDA);
    }

    @Override
    public Uni<Void> reiniciar(String clave) {
        return fabrica.withTransaction(sesion -> sesion.createMutationQuery(REINICIAR)
            .setParameter(PARAMETRO_CLAVE, clave)
            .setParameter(PARAMETRO_VENCIDA, Instant.now().minus(VIGENCIA_MAXIMA))
            .executeUpdate()).replaceWithVoid();
    }

    @Override
    public Uni<Long> purgarAnterioresA(Instant limite) {
        return fabrica.withTransaction(sesion -> sesion.createMutationQuery(PURGAR)
            .setParameter(PARAMETRO_LIMITE, limite)
            .executeUpdate()).map(Integer::longValue);
    }

    private Uni<Uso> sumarUno(Mutiny.Session sesion, String clave, Duration ventana) {
        Instant ahora = Instant.now();
        return sesion.createMutationQuery(SUMAR)
            .setParameter(PARAMETRO_CLAVE, clave)
            .setParameter(PARAMETRO_VENCIMIENTO, ahora.minus(ventana))
            .setParameter(PARAMETRO_AHORA, ahora)
            .executeUpdate()
            .chain(filas -> filas > 0 ? Uni.createFrom().voidItem() : crear(sesion, clave, ahora))
            .chain(() -> sesion.createSelectionQuery(LEER, LimiteUsoEntity.class)
                .setParameter(PARAMETRO_CLAVE, clave).getSingleResult())
            .map(fila -> armarUso(fila, ventana, ahora));
    }

    private Uni<Void> crear(Mutiny.Session sesion, String clave, Instant ahora) {
        LimiteUsoEntity fila = new LimiteUsoEntity();
        fila.id = UuidV7.generar();
        fila.clave = clave;
        fila.inicioVentana = ahora;
        fila.usos = PRIMER_USO;
        return sesion.persist(fila).chain(sesion::flush);
    }

    /** Lo acumulado y los segundos que faltan para que la ventana venza (redondeados hacia arriba). */
    private static Uso armarUso(LimiteUsoEntity fila, Duration ventana, Instant ahora) {
        Duration restante = Duration.between(ahora, fila.inicioVentana.plus(ventana));
        long segundos = restante.toSeconds() + (restante.toNanosPart() > 0 ? UN_SEGUNDO : SIN_SEGUNDOS);
        return new Uso(fila.usos, Math.max(segundos, SIN_SEGUNDOS));
    }

    private static boolean esClaveRepetida(Throwable error) {
        for (Throwable causa = error; causa != null; causa = causa.getCause()) {
            if (causa instanceof PgException pg && SQLSTATE_UNICO.equals(pg.getSqlState())) {
                return true;
            }
            if (causa.getCause() == causa) {
                break;
            }
        }
        return false;
    }
}
