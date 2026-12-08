package com.facturacion.firma.domain.model.enums;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Claves de configuración por empresa con significado propio (las demás son texto libre). Los colores definen la
 * identidad visual de la empresa: el primario es el de la aplicación y el del número del documento en el RIDE; el
 * secundario es el acento de la aplicación.
 */
public enum ClaveConfiguracion {

    COLOR_PRIMARIO("empresa.color1", true),
    COLOR_SECUNDARIO("empresa.color2", true);

    private static final Pattern COLOR_HEXADECIMAL = Pattern.compile("#[0-9A-Fa-f]{6}");

    private final String clave;
    private final boolean esColor;

    ClaveConfiguracion(String clave, boolean esColor) {
        this.clave = clave;
        this.esColor = esColor;
    }

    public String clave() {
        return clave;
    }

    public boolean esCodigo(String texto) {
        return clave.equals(texto);
    }

    /** {@code true} si la clave guarda un color {@code #RRGGBB}. */
    public static boolean esDeColor(String texto) {
        for (ClaveConfiguracion valor : values()) {
            if (valor.esColor && valor.esCodigo(texto)) {
                return true;
            }
        }
        return false;
    }

    public static boolean esColorValido(String valor) {
        return valor != null && COLOR_HEXADECIMAL.matcher(valor.trim()).matches();
    }

    /** El color en mayúsculas y sin espacios ({@code #1a73e8} → {@code #1A73E8}). */
    public static String normalizarColor(String valor) {
        return valor.trim().toUpperCase(Locale.ROOT);
    }
}
