package com.facturacion.comprobantes.infrastructure.outbox;

import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.quarkus.hibernate.reactive.panache.PanacheRepositoryBase;
import io.smallrye.mutiny.Uni;

@ApplicationScoped
public class OutboxEventRepository implements PanacheRepositoryBase<OutboxEventEntity, UUID> {

    private static final String SQL_TOMAR_TURNO = "select pg_try_advisory_xact_lock(hashtext(current_schema() || '.outbox'))";
    private static final String SQL_LOTE_PENDIENTE = "select * from outbox_event where published_at is null "
        + "order by created_at limit ?1 for update skip locked";

    /**
     * Próximo lote de eventos sin publicar. Un solo relay por servicio publica a la vez: quien obtiene el bloqueo
     * consultivo {@code pg_try_advisory_xact_lock} toma el lote y el resto de las instancias recibe una lista vacía,
     * así dos instancias no publican en paralelo eventos del mismo agregado y no se invierte su orden en Kafka. El
     * bloqueo dura lo que la transacción (los relays son {@code @WithTransaction}) y funciona con PgBouncer en modo
     * transaction. El lote usa {@code FOR UPDATE SKIP LOCKED} y es consulta nativa porque Hibernate Reactive Panache no
     * soporta hints de bloqueo ("Hints not supported yet": {@code withHint} rompía el relay en tiempo de ejecución).
     */
    public Uni<List<OutboxEventEntity>> obtenerLotePendienteDePublicar(int batchSize) {
        return Panache.getSession().chain(session -> session
            .createNativeQuery(SQL_TOMAR_TURNO, Boolean.class)
            .getSingleResult()
            .chain(turno -> Boolean.TRUE.equals(turno)
                ? session.createNativeQuery(SQL_LOTE_PENDIENTE, OutboxEventEntity.class)
                    .setParameter(1, batchSize)
                    .getResultList()
                : Uni.createFrom().item(List.<OutboxEventEntity>of())));
    }
}
