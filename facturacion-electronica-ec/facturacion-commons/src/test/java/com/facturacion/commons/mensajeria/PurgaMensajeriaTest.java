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
    private static final String OUTBOX = "outbox";
    private static final String INBOX = "inbox";

    /** Doble sin base de datos: anota qué se borró y hasta cuándo, y responde con cantidades fijas. */
    private static final class PurgaRegistrada extends PurgaMensajeria {

        final List<String> tablas = new ArrayList<>();
        final List<Instant> limites = new ArrayList<>();

        PurgaRegistrada(boolean habilitada) {
            super(null, habilitada, Duration.ofDays(7), Duration.ofDays(30));
        }

        @Override
        protected Uni<Long> borrarPublicadosAnterioresA(Instant limite) {
            tablas.add(OUTBOX);
            limites.add(limite);
            return Uni.createFrom().item(4L);
        }

        @Override
        protected Uni<Long> borrarProcesadosAnterioresA(Instant limite) {
            tablas.add(INBOX);
            limites.add(limite);
            return Uni.createFrom().item(6L);
        }
    }

    @Test
    void testDeberiaBorrarElOutboxPublicadoConSuPlazoYElInboxConElSuyo() {
        PurgaRegistrada purga = new PurgaRegistrada(true);

        long total = purga.purgarAnterioresA(AHORA).await().indefinitely();

        assertEquals(10L, total);
        assertEquals(List.of(OUTBOX, INBOX), purga.tablas);
        assertEquals(List.of(AHORA.minus(Duration.ofDays(7)), AHORA.minus(Duration.ofDays(30))), purga.limites);
    }

    @Test
    void testDeberiaNoTocarLaBaseSiLaPurgaEstaApagada() {
        PurgaRegistrada purga = new PurgaRegistrada(false);

        purga.purgarPeriodicamente().await().indefinitely();

        assertTrue(purga.tablas.isEmpty());
    }

    @Test
    void testDeberiaSeguirSiUnBorradoFallaSinPropagarElError() {
        PurgaMensajeria purga = new PurgaMensajeria(null, true, Duration.ofDays(7), Duration.ofDays(30)) {
            @Override
            protected Uni<Long> borrarPublicadosAnterioresA(Instant limite) {
                return Uni.createFrom().failure(new IllegalStateException("sin base"));
            }
        };

        purga.purgarPeriodicamente().await().indefinitely();
    }
}
