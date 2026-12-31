package com.facturacion.commons.imagen;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.zip.CRC32;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;

class ReductorImagenTest {

    private static byte[] dibujar(int ancho, int alto, int clase, String formato) throws IOException {
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(ancho, alto, clase), formato, salida);
        return salida.toByteArray();
    }

    private static BufferedImage leer(byte[] contenido) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(contenido));
    }

    /** Un PNG pequeño cuya cabecera dice medir lo que se indique: la bomba de descompresión. */
    private static byte[] falsearDimensiones(int ancho, int alto) throws IOException {
        byte[] png = dibujar(1, 1, BufferedImage.TYPE_INT_RGB, "png");
        escribirEntero(png, 16, ancho);
        escribirEntero(png, 20, alto);
        CRC32 crc = new CRC32();
        crc.update(png, 12, 17);
        escribirEntero(png, 29, (int) crc.getValue());
        return png;
    }

    private static void escribirEntero(byte[] destino, int posicion, int valor) {
        for (int indice = 0; indice < 4; indice++) {
            destino[posicion + indice] = (byte) (valor >>> (24 - 8 * indice));
        }
    }

    @Test
    void testDeberiaReducirElLadoMayorSinDeformarYSinPerderLaTransparencia() throws IOException {
        byte[] grande = dibujar(1543, 1390, BufferedImage.TYPE_INT_ARGB, "png");

        BufferedImage reducida = leer(ReductorImagen.reducir(grande, TipoImagen.PNG, 600).orElseThrow());

        assertEquals(600, reducida.getWidth());
        assertEquals(541, reducida.getHeight());
        assertTrue(reducida.getColorModel().hasAlpha());
    }

    @Test
    void testDeberiaConservarElFormatoJpeg() throws IOException {
        byte[] grande = dibujar(800, 1200, BufferedImage.TYPE_INT_RGB, "jpeg");

        byte[] reducida = ReductorImagen.reducir(grande, TipoImagen.JPEG, 600).orElseThrow();

        assertEquals(TipoImagen.JPEG, TipoImagen.detectar(reducida).orElseThrow());
        assertEquals(400, leer(reducida).getWidth());
        assertEquals(600, leer(reducida).getHeight());
    }

    @Test
    void testDeberiaDevolverLosMismosBytesSiYaCabe() throws IOException {
        byte[] pequena = dibujar(600, 200, BufferedImage.TYPE_INT_RGB, "png");

        assertArrayEquals(pequena, ReductorImagen.reducir(pequena, TipoImagen.PNG, 600).orElseThrow());
    }

    @Test
    void testDeberiaNoLeerUnArchivoDanadoNiUnoQueDeclaraDemasiadosPixeles() throws IOException {
        byte[] soloCabecera = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

        assertTrue(ReductorImagen.reducir(soloCabecera, TipoImagen.PNG, 600).isEmpty());
        assertTrue(ReductorImagen.reducir(falsearDimensiones(20_000, 20_000), TipoImagen.PNG, 600).isEmpty());
    }
}
