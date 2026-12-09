package com.facturacion.commons.limite;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

/** Solo borra contadores cuya ventana ya no puede seguir vigente, y apagada no toca la base. */
class PurgaLimitesTest {

    private static final Instant AHORA = Instant.parse("2026-12-08T12:00:00Z");

    private static final class PurgaRegistrada extends PurgaLimites {

        final List<Instant> limites = new ArrayList<>();

        PurgaRegistrada(boolean habilitada) {
            super(null, habilitada);
        }

        @Override
        protected Uni<Long> borrarAnterioresA(Instant limite) {
            limites.add(limite);
            return Uni.createFrom().item(3L);
        }
    }

    @Test
    void testDeberiaBorrarSoloLosContadoresQueEmpezaronAntesDeLaVentanaMaxima() {
        PurgaRegistrada purga = new PurgaRegistrada(true);

        long borrados = purga.purgarVencidosA(AHORA).await().indefinitely();

        assertEquals(3L, borrados);
        assertEquals(List.of(AHORA.minus(PurgaLimites.VENTANA_MAXIMA)), purga.limites);
    }

    @Test
    void testDeberiaNoTocarLaBaseSiLaPurgaEstaApagada() {
        PurgaRegistrada purga = new PurgaRegistrada(false);

        purga.purgarPeriodicamente().await().indefinitely();

        assertTrue(purga.limites.isEmpty());
    }
}
