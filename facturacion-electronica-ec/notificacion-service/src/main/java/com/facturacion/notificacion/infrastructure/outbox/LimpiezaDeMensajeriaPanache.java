package com.facturacion.notificacion.infrastructure.outbox;

import java.time.Instant;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.hibernate.reactive.mutiny.Mutiny;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.mensajeria.LimpiezaDeMensajeria;

/** Borra de {@code outbox_event} y {@code processed_message} lo que ya cumplió su función; cada borrado se confirma solo. */
@ApplicationScoped
public class LimpiezaDeMensajeriaPanache implements LimpiezaDeMensajeria {

    private static final String BORRAR_PUBLICADOS =
        "delete from OutboxEventEntity e where e.publishedAt is not null and e.publishedAt < :limite";
    private static final String BORRAR_PROCESADOS = "delete from MensajeProcesadoEntity m where m.processedAt < :limite";
    private static final String PARAMETRO_LIMITE = "limite";

    private final Mutiny.SessionFactory fabrica;

    @Inject
    public LimpiezaDeMensajeriaPanache(Mutiny.SessionFactory fabrica) {
        this.fabrica = fabrica;
    }

    @Override
    public Uni<Long> borrarPublicadosAnterioresA(Instant limite) {
        return borrar(BORRAR_PUBLICADOS, limite);
    }

    @Override
    public Uni<Long> borrarProcesadosAnterioresA(Instant limite) {
        return borrar(BORRAR_PROCESADOS, limite);
    }

    private Uni<Long> borrar(String consulta, Instant limite) {
        return fabrica.withTransaction(sesion -> sesion.createMutationQuery(consulta)
            .setParameter(PARAMETRO_LIMITE, limite).executeUpdate()).map(Integer::longValue);
    }
}
