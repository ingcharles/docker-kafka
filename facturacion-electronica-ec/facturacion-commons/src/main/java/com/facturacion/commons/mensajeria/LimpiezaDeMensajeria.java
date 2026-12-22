package com.facturacion.commons.mensajeria;

import java.time.Instant;

import io.smallrye.mutiny.Uni;

/**
 * Borra la mensajería que ya cumplió su función. Cada servicio con outbox e inbox lo implementa sobre sus tablas
 * {@code outbox_event} y {@code processed_message}: commons no accede a ninguna base.
 */
public interface LimpiezaDeMensajeria {

    /** Borra los eventos del outbox ya publicados antes de {@code limite} (nunca uno sin publicar); devuelve cuántos. */
    Uni<Long> borrarPublicadosAnterioresA(Instant limite);

    /** Borra las marcas del inbox procesadas antes de {@code limite}; devuelve cuántas. */
    Uni<Long> borrarProcesadosAnterioresA(Instant limite);
}
