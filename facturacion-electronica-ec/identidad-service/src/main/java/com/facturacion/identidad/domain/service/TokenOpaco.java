package com.facturacion.identidad.domain.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/** Tokens aleatorios de un solo uso y la huella con la que se guardan (nunca el valor en claro). */
public final class TokenOpaco {

    private static final int BYTES_DEL_TOKEN = 32;
    private static final String ALGORITMO_HUELLA = "SHA-256";
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private TokenOpaco() {
    }

    public static String generar() {
        byte[] bytes = new byte[BYTES_DEL_TOKEN];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String calcularHuella(String valor) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance(ALGORITMO_HUELLA).digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException excepcion) {
            throw new IllegalStateException("La JVM no ofrece " + ALGORITMO_HUELLA, excepcion);
        }
    }
}
