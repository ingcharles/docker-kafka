package com.facturacion.orquestacion.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.domain.service.PoliticaReintentoSaga.Accion;
import com.facturacion.orquestacion.domain.service.PoliticaReintentoSaga.Plazos;

class PoliticaReintentoSagaTest {

    private static final Instant AHORA = Instant.parse("2026-11-05T12:00:00Z");
    private static final Plazos PLAZOS = new Plazos(Duration.ofMinutes(2), Duration.ofMinutes(15), 3);

    private static InstanciaSaga saga(EstadoSaga estado, Duration inactiva, int reintentos) {
        InstanciaSaga saga = InstanciaSaga.iniciar(UUID.randomUUID(), "1722039953001", "x", "PRUEBAS", true);
        saga.setState(estado);
        saga.setUpdatedAt(AHORA.minus(inactiva));
        saga.setReintentos(reintentos);
        return saga;
    }

    @Test
    void testDeberiaEsperarMientrasNoSePaseElPlazoDelEstado() {
        assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.CREADO, Duration.ofSeconds(119), 0), AHORA, PLAZOS));
        assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.FIRMADO, Duration.ofMinutes(14), 0), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaReintentarCuandoSePasaElPlazoYQuedanReintentos() {
        assertEquals(Accion.REINTENTAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.CREADO, Duration.ofMinutes(2), 0), AHORA, PLAZOS));
        assertEquals(Accion.REINTENTAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.FIRMADO, Duration.ofMinutes(16), 2), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaExpirarCuandoSePasaElPlazoYYaNoQuedanReintentos() {
        assertEquals(Accion.EXPIRAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.CREADO, Duration.ofMinutes(3), 3), AHORA, PLAZOS));
        assertEquals(Accion.EXPIRAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.FIRMADO, Duration.ofHours(1), 5), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaDarAlSriUnPlazoMasLargoQueALaFirma() {
        Duration intermedia = Duration.ofMinutes(5);
        assertEquals(Accion.REINTENTAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.CREADO, intermedia, 0), AHORA, PLAZOS));
        assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.FIRMADO, intermedia, 0), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaReintentarLosEstadosDeInventarioConElPlazoDeLaFirma() {
        assertEquals(Accion.REINTENTAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.STOCK_PENDIENTE, Duration.ofMinutes(2), 0), AHORA, PLAZOS));
        assertEquals(Accion.REINTENTAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.STOCK_RESERVADO, Duration.ofMinutes(2), 0), AHORA, PLAZOS));
        assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(saga(EstadoSaga.STOCK_PENDIENTE, Duration.ofSeconds(30), 0), AHORA, PLAZOS));
    }

    @Test
    void testDeberiaNoTocarLosEstadosQueNoSonReintentables() {
        Duration mucho = Duration.ofDays(30);
        for (EstadoSaga estado : EstadoSaga.values()) {
            if (!estado.esReintentable()) {
                assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(saga(estado, mucho, 0), AHORA, PLAZOS), estado.name());
            }
        }
    }

    @Test
    void testDeberiaReintentarSoloLosEstadosQueEsperanRespuestaDeOtroServicio() {
        assertEquals(List.of(EstadoSaga.STOCK_PENDIENTE, EstadoSaga.STOCK_RESERVADO, EstadoSaga.CREADO, EstadoSaga.FIRMADO),
            EstadoSaga.listarReintentables());
    }

    @Test
    void testDeberiaTerminarEnAutorizadoSinNotificacionUnaSagaSinCorreoSinQueElWatchdogLaToque() {
        assertTrue(EstadoSaga.AUTORIZADO_SIN_NOTIFICACION.esTerminal());
        assertFalse(EstadoSaga.AUTORIZADO_SIN_NOTIFICACION.esReintentable());
        InstanciaSaga sinCorreo = InstanciaSaga.iniciar(UUID.randomUUID(), "1722039953001", "x", "PRUEBAS", false);
        assertFalse(sinCorreo.isNotificacionEsperada());
        assertTrue(InstanciaSaga.iniciar(UUID.randomUUID(), "1722039953001", "x", "PRUEBAS", true).isNotificacionEsperada());
        sinCorreo.setState(EstadoSaga.AUTORIZADO_SIN_NOTIFICACION);
        sinCorreo.setUpdatedAt(AHORA.minus(Duration.ofDays(30)));
        assertEquals(Accion.ESPERAR, PoliticaReintentoSaga.decidir(sinCorreo, AHORA, PLAZOS));
    }

    @Test
    void testDeberiaClasificarLosEstadosTerminalesComoNoReintentablesYAutorizadoComoNiTerminalNiReintentable() {
        for (EstadoSaga estado : EstadoSaga.values()) {
            assertFalse(estado.esTerminal() && estado.esReintentable(), estado.name());
        }
        assertFalse(EstadoSaga.AUTORIZADO.esTerminal());
        assertFalse(EstadoSaga.AUTORIZADO.esReintentable());
        assertTrue(EstadoSaga.EXPIRADA.esTerminal());
    }
}
