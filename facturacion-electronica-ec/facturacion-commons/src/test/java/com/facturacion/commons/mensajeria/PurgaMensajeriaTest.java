package com.facturacion.commons.mensajeria;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

/** La purga borra por plazo, separa outbox (solo lo publicado) de inbox, y apagada no toca la base. */
class PurgaMensajeriaTest {

    private static final Instant AHORA = Instant.parse("2026-12-03T12:00:00Z");

    /** Doble sin base de datos: anota cada sentencia y su límite, y responde con filas fijas. */
    private static final class PurgaRegistrada extends PurgaMensajeria {

        final List<String> sentencias = new ArrayList<>();
        final List<Instant> limites = new ArrayList<>();

        PurgaRegistrada(boolean habilitada) {
            super(null, habilitada, Duration.ofDays(7), Duration.ofDays(30));
        }

        @Override
        protected Uni<Long> borrarAnterioresA(String sentencia, Instant limite) {
            sentencias.add(sentencia);
            limites.add(limite);
            return Uni.createFrom().item(sentencias.size() == 1 ? 4L : 6L);
        }
    }

    @Test
    void testDeberiaBorrarElOutboxPublicadoConSuPlazoYElInboxConElSuyo() {
        PurgaRegistrada purga = new PurgaRegistrada(true);

        long total = purga.purgarAnterioresA(AHORA).await().indefinitely();

        assertEquals(10L, total);
        assertEquals(2, purga.sentencias.size());
        assertTrue(purga.sentencias.get(0).contains("outbox_event") && purga.sentencias.get(0).contains("published_at IS NOT NULL"));
        assertTrue(purga.sentencias.get(1).contains("processed_message"));
        assertEquals(AHORA.minus(Duration.ofDays(7)), purga.limites.get(0));
        assertEquals(AHORA.minus(Duration.ofDays(30)), purga.limites.get(1));
    }

    @Test
    void testDeberiaNoTocarLaBaseSiLaPurgaEstaApagada() {
        PurgaRegistrada purga = new PurgaRegistrada(false);

        purga.purgarPeriodicamente().await().indefinitely();

        assertTrue(purga.sentencias.isEmpty());
    }

    @Test
    void testDeberiaSeguirSiUnaSentenciaFallaSinPropagarElError() {
        PurgaMensajeria purga = new PurgaMensajeria(null, true, Duration.ofDays(7), Duration.ofDays(30)) {
            @Override
            protected Uni<Long> borrarAnterioresA(String sentencia, Instant limite) {
                return Uni.createFrom().failure(new IllegalStateException("sin base"));
            }
        };

        purga.purgarPeriodicamente().await().indefinitely();
    }
}
