package com.facturacion.inventario.domain.model.enums;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class FormatoImagenTest {

    @Test
    void testDeberiaReconocerLosFormatosPorSuContenido() {
        assertEquals(Optional.of(FormatoImagen.PNG),
            FormatoImagen.detectar(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}));
        assertEquals(Optional.of(FormatoImagen.JPEG),
            FormatoImagen.detectar(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0}));
        assertEquals(Optional.of(FormatoImagen.GIF), FormatoImagen.detectar(convertirABytes("GIF89a")));
        assertEquals(Optional.of(FormatoImagen.WEBP), FormatoImagen.detectar(convertirABytes("RIFF0000WEBPVP8 ")));
    }

    @Test
    void testDeberiaRechazarUnContenidoQueNoEsImagen() {
        assertEquals(Optional.empty(), FormatoImagen.detectar(convertirABytes("<html><script></script></html>")));
        assertEquals(Optional.empty(), FormatoImagen.detectar(new byte[] {1}));
    }

    private static byte[] convertirABytes(String texto) {
        return texto.getBytes(StandardCharsets.US_ASCII);
    }
}
