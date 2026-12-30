package com.facturacion.identidad.domain.service;

import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.OptionalLong;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Códigos de un solo uso por tiempo (TOTP, RFC 6238) con los parámetros que entienden las aplicaciones de
 * autenticación: HMAC-SHA1, 6 dígitos y un código nuevo cada 30 segundos. También los códigos de recuperación.
 */
public final class CodigoTotp {

    public static final int DIGITOS = 6;
    public static final int SEGUNDOS_POR_PASO = 30;

    private static final String ALGORITMO = "HmacSHA1";
    private static final int BYTES_DEL_SECRETO = 20;
    private static final int BYTES_DEL_CODIGO_DE_RECUPERACION = 10;
    private static final int LARGO_DEL_GRUPO = 4;
    private static final String ALFABETO_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final int BITS_POR_CARACTER = 5;
    private static final int BITS_POR_BYTE = 8;
    private static final String SEPARADORES = "[\\s-]+";
    private static final String FORMATO_URI = "otpauth://totp/%s:%s?secret=%s&issuer=%s&algorithm=SHA1&digits=%d&period=%d";
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private CodigoTotp() {
    }

    public static byte[] generarSecreto() {
        return generarBytes(BYTES_DEL_SECRETO);
    }

    /** 80 bits al azar en grupos de cuatro letras y números, para escribirlos a mano. */
    public static String generarCodigoDeRecuperacion() {
        String texto = convertirABase32(generarBytes(BYTES_DEL_CODIGO_DE_RECUPERACION));
        StringBuilder agrupado = new StringBuilder(texto);
        for (int posicion = texto.length() - LARGO_DEL_GRUPO; posicion > 0; posicion -= LARGO_DEL_GRUPO) {
            agrupado.insert(posicion, '-');
        }
        return agrupado.toString();
    }

    /** Sin espacios ni guiones y en mayúsculas: como se escribió no cambia el código. */
    public static String normalizar(String codigo) {
        return codigo.replaceAll(SEPARADORES, "").toUpperCase(Locale.ROOT);
    }

    public static long calcularPaso(Instant instante) {
        return instante.getEpochSecond() / SEGUNDOS_POR_PASO;
    }

    public static String calcularCodigo(byte[] secreto, long paso, int digitos) {
        try {
            Mac mac = Mac.getInstance(ALGORITMO);
            mac.init(new SecretKeySpec(secreto, ALGORITMO));
            byte[] firma = mac.doFinal(ByteBuffer.allocate(Long.BYTES).putLong(paso).array());
            // Truncado dinámico de la RFC 4226: el último medio byte dice desde dónde se leen 31 bits.
            int inicio = firma[firma.length - 1] & 0x0F;
            int binario = ByteBuffer.wrap(firma, inicio, Integer.BYTES).getInt() & Integer.MAX_VALUE;
            int modulo = (int) Math.pow(10, digitos);
            return String.format("%0" + digitos + "d", binario % modulo);
        } catch (GeneralSecurityException excepcion) {
            throw new IllegalStateException("La JVM no ofrece " + ALGORITMO, excepcion);
        }
    }

    /**
     * El paso cuyo código coincide, admitiendo {@code tolerancia} pasos de desfase del reloj. Solo vale un paso
     * posterior al último usado, así un código no sirve dos veces.
     */
    public static OptionalLong buscarPaso(byte[] secreto, String codigo, Instant ahora, int tolerancia, Long ultimoPaso) {
        long actual = calcularPaso(ahora);
        byte[] recibido = codigo.getBytes(StandardCharsets.UTF_8);
        for (long paso = actual - tolerancia; paso <= actual + tolerancia; paso++) {
            byte[] esperado = calcularCodigo(secreto, paso, DIGITOS).getBytes(StandardCharsets.UTF_8);
            if (MessageDigest.isEqual(esperado, recibido) && (ultimoPaso == null || paso > ultimoPaso)) {
                return OptionalLong.of(paso);
            }
        }
        return OptionalLong.empty();
    }

    /** Dirección {@code otpauth://} que la aplicación de autenticación lee del código QR. */
    public static String armarUri(String emisor, String cuenta, byte[] secreto) {
        String emisorCodificado = codificar(emisor);
        return FORMATO_URI.formatted(emisorCodificado, codificar(cuenta), convertirABase32(secreto), emisorCodificado,
            DIGITOS, SEGUNDOS_POR_PASO);
    }

    public static String convertirABase32(byte[] datos) {
        StringBuilder texto = new StringBuilder();
        int acumulado = 0;
        int bits = 0;
        for (byte dato : datos) {
            acumulado = (acumulado << BITS_POR_BYTE) | (dato & 0xFF);
            bits += BITS_POR_BYTE;
            while (bits >= BITS_POR_CARACTER) {
                bits -= BITS_POR_CARACTER;
                texto.append(ALFABETO_BASE32.charAt((acumulado >> bits) & 0x1F));
            }
        }
        if (bits > 0) {
            texto.append(ALFABETO_BASE32.charAt((acumulado << (BITS_POR_CARACTER - bits)) & 0x1F));
        }
        return texto.toString();
    }

    private static String codificar(String texto) {
        return URLEncoder.encode(texto, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static byte[] generarBytes(int cantidad) {
        byte[] bytes = new byte[cantidad];
        ALEATORIO.nextBytes(bytes);
        return bytes;
    }
}
