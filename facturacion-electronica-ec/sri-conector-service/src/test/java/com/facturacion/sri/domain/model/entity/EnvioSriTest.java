package com.facturacion.sri.domain.model.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.facturacion.sri.domain.model.enums.EstadoEnvioSri;

class EnvioSriTest {

    private static EnvioSri crearEnvio(EstadoEnvioSri estado, int intentos) {
        EnvioSri envio = new EnvioSri();
        envio.setEstado(estado);
        envio.setIntentosAutorizacion(intentos);
        return envio;
    }

    @Test
    void testDeberiaAplicarLaConsultaSiElEnvioSigueRecibidoYSinNuevosIntentos() {
        assertTrue(crearEnvio(EstadoEnvioSri.RECIBIDO, 3).esConsultaVigente(3));
    }

    @Test
    void testDeberiaDescartarLaConsultaSiOtraInstanciaYaSumoUnIntento() {
        assertFalse(crearEnvio(EstadoEnvioSri.RECIBIDO, 4).esConsultaVigente(3));
    }

    @Test
    void testDeberiaDescartarLaConsultaSiOtraInstanciaYaResolvioElEnvio() {
        assertFalse(crearEnvio(EstadoEnvioSri.AUTORIZADO, 4).esConsultaVigente(3));
        assertFalse(crearEnvio(EstadoEnvioSri.NO_AUTORIZADO, 4).esConsultaVigente(3));
        assertFalse(crearEnvio(EstadoEnvioSri.ERROR_CONSULTA, 20).esConsultaVigente(19));
    }

    @Test
    void testDeberiaReabrirLaConsultaDeUnEnvioEnErrorConsultaConLosIntentosEnCero() {
        EnvioSri envio = crearEnvio(EstadoEnvioSri.ERROR_CONSULTA, 20);
        envio.setUltimaConsultaEn(Instant.now());

        assertTrue(envio.reabrirConsulta());

        assertEquals(EstadoEnvioSri.RECIBIDO, envio.getEstado());
        assertEquals(0, envio.getIntentosAutorizacion());
        assertNull(envio.getUltimaConsultaEn());
        assertTrue(envio.esConsultaVigente(0));
    }

    @Test
    void testDeberiaNoReabrirLaConsultaDeUnEnvioQueNoEstaEnErrorConsulta() {
        for (EstadoEnvioSri estado : EstadoEnvioSri.values()) {
            if (EstadoEnvioSri.ERROR_CONSULTA.equals(estado)) {
                continue;
            }
            EnvioSri envio = crearEnvio(estado, 3);

            assertFalse(envio.reabrirConsulta(), estado.name());

            assertEquals(estado, envio.getEstado());
            assertEquals(3, envio.getIntentosAutorizacion());
        }
    }
}
