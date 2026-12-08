package com.facturacion.commons.id;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

class UuidV7Test {

    @Test
    void testDeberiaGenerarVersion7ConVarianteRfc() {
        UUID id = UuidV7.generar();

        assertTrue(UuidV7.esV7(id));
        assertEquals(7, id.version());
        assertEquals(2, id.variant());
    }

    @Test
    void testDeberiaIncrustarLosMilisegundosIndicados() {
        long milisegundos = 1_796_000_000_123L;

        assertEquals(milisegundos, UuidV7.extraerMilisegundos(UuidV7.generar(milisegundos)));
    }

    @Test
    void testDeberiaOrdenarPorHoraDeCreacion() {
        UUID antes = UuidV7.generar(1_796_000_000_000L);
        UUID despues = UuidV7.generar(1_796_000_000_001L);

        assertTrue(antes.toString().compareTo(despues.toString()) < 0);
    }

    @Test
    void testDeberiaGenerarIdentificadoresDistintosEnElMismoMilisegundo() {
        Set<UUID> ids = new HashSet<>();
        for (int i = 0; i < 10_000; i++) {
            ids.add(UuidV7.generar(1_796_000_000_000L));
        }

        assertEquals(10_000, ids.size());
    }

    @Test
    void testDeberiaRechazarUnUuidAleatorioComoV7() {
        assertTrue(!UuidV7.esV7(UUID.randomUUID()));
    }
}
