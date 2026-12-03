package com.facturacion.orquestacion.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.domain.service.PoliticaReenvioNotificacion.Accion;

/** Qué hace el job de reenvío con cada saga: reenviar, dar por perdido el resultado o esperar. */
class PoliticaReenvioNotificacionTest {

    private static final Instant AHORA = Instant.parse("2026-11-17T20:00:00Z");
    private static final PoliticaReenvioNotificacion.Plazos PLAZOS =
        new PoliticaReenvioNotificacion.Plazos(Duration.ofMinutes(15), Duration.ofMinutes(10), 3);

    private InstanciaSaga saga(EstadoSaga estado, long minutosQuieta, int intentos, boolean notificacionEsperada) {
        InstanciaSaga saga = InstanciaSaga.iniciar(UUID.randomUUID(), "1722039953001", "1".repeat(49), "PRUEBAS",
            notificacionEsperada);
        saga.setState(estado);
        saga.setUpdatedAt(AHORA.minus(Duration.ofMinutes(minutosQuieta)));
        saga.setReintentosNotificacion(intentos);
        return saga;
    }

    @Test
    void testDeberiaReenviarUnaFallidaQueLlevaQuietaLaEsperaMinimaYTieneIntentos() {
        assertEquals(Accion.REENVIAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.NOTIFICACION_FALLIDA, 15, 0, true), AHORA, PLAZOS));
        assertEquals(Accion.REENVIAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.NOTIFICACION_FALLIDA, 120, 2, true), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaEsperarAntesDeReenviarUnaFallidaReciente() {
        assertEquals(Accion.ESPERAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.NOTIFICACION_FALLIDA, 14, 0, true), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaNoReenviarConLosTresIntentosAgotados() {
        assertEquals(Accion.ESPERAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.NOTIFICACION_FALLIDA, 600, 3, true), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaVolverANotificacionFallidaUnaAutorizadaSinRespuestaTrasElPlazo() {
        assertEquals(Accion.DAR_POR_SIN_RESPUESTA, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.AUTORIZADO, 10, 1, true), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaNoTocarUnaAutorizadaDentroDelPlazoOSinNotificacionEsperada() {
        assertEquals(Accion.ESPERAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.AUTORIZADO, 9, 0, true), AHORA, PLAZOS));
        assertEquals(Accion.ESPERAR, PoliticaReenvioNotificacion.decidir(
            saga(EstadoSaga.AUTORIZADO, 600, 0, false), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaIgnorarLosDemasEstados() {
        for (EstadoSaga estado : EstadoSaga.values()) {
            if (EstadoSaga.AUTORIZADO.equals(estado) || EstadoSaga.NOTIFICACION_FALLIDA.equals(estado)) {
                continue;
            }
            assertEquals(Accion.ESPERAR, PoliticaReenvioNotificacion.decidir(saga(estado, 600, 0, true), AHORA, PLAZOS),
                estado.name());
        }
    }
}
