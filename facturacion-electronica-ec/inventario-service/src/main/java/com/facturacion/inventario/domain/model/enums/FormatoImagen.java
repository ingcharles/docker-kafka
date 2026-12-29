package com.facturacion.inventario.domain.model.enums;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Formatos admitidos para las imágenes de productos, reconocidos por su contenido: el tipo que declara quien sube el
 * archivo no es confiable.
 */
public enum FormatoImagen {

    JPEG("image/jpeg", 0, new int[] {0xFF, 0xD8, 0xFF}),
    PNG("image/png", 0, new int[] {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}),
    GIF("image/gif", 0, new int[] {'G', 'I', 'F', '8'}),
    /** El contenedor es RIFF; lo que lo distingue va después del tamaño. */
    WEBP("image/webp", 8, new int[] {'W', 'E', 'B', 'P'});

    private static final int MASCARA_BYTE = 0xFF;

    private final String tipoContenido;
    private final int posicion;
    private final int[] firma;

    FormatoImagen(String tipoContenido, int posicion, int[] firma) {
        this.tipoContenido = tipoContenido;
        this.posicion = posicion;
        this.firma = firma;
    }

    public String tipoContenido() {
        return tipoContenido;
    }

    public static Optional<FormatoImagen> detectar(byte[] contenido) {
        return Arrays.stream(values()).filter(formato -> formato.tieneLaFirma(contenido)).findFirst();
    }

    public static List<String> listarTiposContenido() {
        return Arrays.stream(values()).map(FormatoImagen::tipoContenido).toList();
    }

    private boolean tieneLaFirma(byte[] contenido) {
        if (contenido.length < posicion + firma.length) {
            return false;
        }
        for (int indice = 0; indice < firma.length; indice++) {
            if ((contenido[posicion + indice] & MASCARA_BYTE) != firma[indice]) {
                return false;
            }
        }
        return true;
    }
}
