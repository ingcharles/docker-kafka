package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;

import org.apache.kafka.common.TopicPartition;
import org.junit.jupiter.api.Test;

class RevocacionesCargadasVerificacionTest {

    private static final String TOPICO = "facturacion.apikey.revocaciones.v1";
    private static final TopicPartition PARTICION_0 = new TopicPartition(TOPICO, 0);
    private static final TopicPartition PARTICION_1 = new TopicPartition(TOPICO, 1);

    @Test
    void testDeberiaNoEstarListoSinParticionesAsignadas() {
        assertFalse(RevocacionesCargadasVerificacion.esLecturaCompleta(Map.of(), Map.of()));
    }

    @Test
    void testDeberiaNoEstarListoSiAlgunaParticionTieneMensajesSinLeer() {
        Map<TopicPartition, Long> posiciones = Map.of(PARTICION_0, 10L, PARTICION_1, 3L);
        Map<TopicPartition, Long> finales = Map.of(PARTICION_0, 10L, PARTICION_1, 7L);

        assertFalse(RevocacionesCargadasVerificacion.esLecturaCompleta(posiciones, finales));
    }

    @Test
    void testDeberiaEstarListoCuandoTodasLasPosicionesAlcanzaronElFinal() {
        Map<TopicPartition, Long> posiciones = Map.of(PARTICION_0, 10L, PARTICION_1, 7L);
        Map<TopicPartition, Long> finales = Map.of(PARTICION_0, 10L, PARTICION_1, 7L);

        assertTrue(RevocacionesCargadasVerificacion.esLecturaCompleta(posiciones, finales));
    }

    @Test
    void testDeberiaEstarListoConUnTopicoVacioYParticionesAsignadas() {
        assertTrue(RevocacionesCargadasVerificacion.esLecturaCompleta(Map.of(PARTICION_0, 0L), Map.of(PARTICION_0, 0L)));
    }

    @Test
    void testDeberiaNoEstarListoSiFaltaElFinalDeUnaParticion() {
        assertFalse(RevocacionesCargadasVerificacion.esLecturaCompleta(Map.of(PARTICION_0, 5L), Map.of()));
    }
}
