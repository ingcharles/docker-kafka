package com.facturacion.firma.domain.model.enums;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Claves de configuración por empresa con significado propio (las demás son texto libre). Los colores definen la
 * identidad visual de la empresa: el primario es el de la aplicación y el del número del documento en el RIDE; el
 * secundario es el acento de la aplicación. La clase de color es el código del catálogo {@code color_interfaz} que viste
 * la interfaz.
 */
public enum ClaveConfiguracion {

    COLOR_PRIMARIO("empresa.color1", true),
    COLOR_SECUNDARIO("empresa.color2", true),
    CLASE_COLOR("empresa.color_clase", false),
    ANCHO_TICKET("empresa.ancho_ticket", false);

    private static final Pattern COLOR_HEXADECIMAL = Pattern.compile("#[0-9A-Fa-f]{6}");
    private static final Pattern CODIGO_DE_COLOR = Pattern.compile("[A-Z][A-Z_]{0,29}");

    private static final Pattern MILIMETROS = Pattern.compile("[1-9]\\d{1,2}");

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
    /** El código de un color del catálogo: la interfaz lo usa como nombre de clase CSS. */
    public static boolean esCodigoDeColorValido(String valor) {
        return valor != null && CODIGO_DE_COLOR.matcher(valor).matches();
    }


    /** El ancho del papel del ticket en milímetros, como el código del catálogo {@code ancho_ticket}. */
    public static boolean esAnchoValido(String valor) {
        return valor != null && MILIMETROS.matcher(valor).matches();
    }

    /** El color en mayúsculas y sin espacios ({@code #1a73e8} → {@code #1A73E8}). */
    public static String normalizarColor(String valor) {
        return valor.trim().toUpperCase(Locale.ROOT);
    }
}
