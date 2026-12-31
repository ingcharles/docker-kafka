package com.facturacion.commons.imagen;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Optional;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

/** Ajusta una imagen PNG o JPEG a un lado máximo en píxeles. Es trabajo de CPU: se llama fuera del hilo de eventos. */
public final class ReductorImagen {

    /** Tope de píxeles que se decodifican: un archivo pequeño puede declarar una imagen que no cabe en memoria. */
    private static final long MAXIMO_PIXELES = 24_000_000L;

    private ReductorImagen() {
    }

    /**
     * La imagen con su lado mayor en {@code ladoMaximo} píxeles como mucho, en el mismo formato y sin deformarla. Si ya
     * cabe devuelve los mismos bytes, sin decodificarlos. Vacío si no se puede leer o declara demasiados píxeles.
     */
    public static Optional<byte[]> reducir(byte[] contenido, TipoImagen tipo, int ladoMaximo) {
        try (ImageInputStream entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(contenido))) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(entrada);
            if (!lectores.hasNext()) {
                return Optional.empty();
            }
            ImageReader lector = lectores.next();
            try {
                lector.setInput(entrada);
                int ancho = lector.getWidth(0);
                int alto = lector.getHeight(0);
                if ((long) ancho * alto > MAXIMO_PIXELES) {
                    return Optional.empty();
                }
                return Optional.of(Math.max(ancho, alto) <= ladoMaximo ? contenido
                    : codificar(escalar(lector.read(0), tipo, ladoMaximo), tipo));
            } finally {
                lector.dispose();
            }
        } catch (IOException | RuntimeException excepcion) {
            // Un archivo dañado hace fallar al lector de formas distintas; para quien lo sube es lo mismo: no se puede leer.
            return Optional.empty();
        }
    }

    /** Reduce por mitades antes del paso final: de un solo salto grande se pierden los trazos finos. */
    private static BufferedImage escalar(BufferedImage original, TipoImagen tipo, int ladoMaximo) {
        double factor = (double) ladoMaximo / Math.max(original.getWidth(), original.getHeight());
        int anchoFinal = Math.max(1, (int) Math.round(original.getWidth() * factor));
        int altoFinal = Math.max(1, (int) Math.round(original.getHeight() * factor));
        int clase = TipoImagen.PNG.equals(tipo) && original.getColorModel().hasAlpha()
            ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;

        BufferedImage actual = original;
        do {
            int ancho = Math.max(anchoFinal, actual.getWidth() / 2);
            int alto = Math.max(altoFinal, actual.getHeight() / 2);
            BufferedImage paso = new BufferedImage(ancho, alto, clase);
            Graphics2D lienzo = paso.createGraphics();
            lienzo.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            lienzo.drawImage(actual, 0, 0, ancho, alto, null);
            lienzo.dispose();
            actual = paso;
        } while (actual.getWidth() > anchoFinal || actual.getHeight() > altoFinal);
        return actual;
    }

    private static byte[] codificar(BufferedImage imagen, TipoImagen tipo) throws IOException {
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        ImageIO.write(imagen, tipo.name().toLowerCase(Locale.ROOT), salida);
        return salida.toByteArray();
    }
}
