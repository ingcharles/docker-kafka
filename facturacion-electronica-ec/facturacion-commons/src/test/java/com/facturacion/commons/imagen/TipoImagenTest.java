package com.facturacion.commons.imagen;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Test;

class TipoImagenTest {

    @Test
    void testDeberiaReconocerUnPngPorSusPrimerosBytes() {
        Optional<TipoImagen> tipo = TipoImagen.detectar(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1});

        assertEquals(TipoImagen.PNG, tipo.orElseThrow());
        assertEquals("image/png", tipo.orElseThrow().tipoContenido());
    }

    @Test
    void testDeberiaReconocerUnJpegPorSusPrimerosBytes() {
        Optional<TipoImagen> tipo = TipoImagen.detectar(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0});

        assertEquals("image/jpeg", tipo.orElseThrow().tipoContenido());
    }

    @Test
    void testDeberiaNoReconocerOtrosContenidosVaciosNiNulos() {
        assertTrue(TipoImagen.detectar(new byte[] {'G', 'I', 'F', '8'}).isEmpty());
        assertTrue(TipoImagen.detectar(new byte[] {(byte) 0x89, 'P', 'N', 'G'}).isEmpty()); // firma incompleta
        assertTrue(TipoImagen.detectar(new byte[0]).isEmpty());
        assertTrue(TipoImagen.detectar(null).isEmpty());
    }
}
