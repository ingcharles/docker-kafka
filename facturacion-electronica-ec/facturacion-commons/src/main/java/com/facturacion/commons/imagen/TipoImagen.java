package com.facturacion.commons.imagen;

import java.util.Optional;

/**
 * Formatos de imagen que admiten el RIDE y el correo para el logo de la empresa, reconocidos por sus primeros bytes: ni
 * el nombre del archivo ni el Content-Type que mande el cliente son confiables.
 */
public enum TipoImagen {

    PNG("image/png", 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A),
    JPEG("image/jpeg", 0xFF, 0xD8, 0xFF);

    private static final int MASCARA_BYTE = 0xFF;

    private final String tipoContenido;
    private final int[] firma;

    TipoImagen(String tipoContenido, int... firma) {
        this.tipoContenido = tipoContenido;
        this.firma = firma;
    }

    /** Tipo MIME para la cabecera Content-Type. */
    public String tipoContenido() {
        return tipoContenido;
    }

    /** El formato del contenido según sus primeros bytes; vacío si no es PNG ni JPEG (o es {@code null}). */
    public static Optional<TipoImagen> detectar(byte[] contenido) {
        if (contenido == null) {
            return Optional.empty();
        }
        for (TipoImagen tipo : values()) {
            if (tipo.tieneLaFirmaAlInicio(contenido)) {
                return Optional.of(tipo);
            }
        }
        return Optional.empty();
    }

    private boolean tieneLaFirmaAlInicio(byte[] contenido) {
        if (contenido.length < firma.length) {
            return false;
        }
        for (int indice = 0; indice < firma.length; indice++) {
            if ((contenido[indice] & MASCARA_BYTE) != firma[indice]) {
                return false;
            }
        }
        return true;
    }
}
