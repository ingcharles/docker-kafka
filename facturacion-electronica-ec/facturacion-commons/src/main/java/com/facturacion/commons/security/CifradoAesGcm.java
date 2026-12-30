package com.facturacion.commons.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Cifrado en reposo AES-256-GCM con una clave maestra del ambiente. El resultado lleva delante el vector de
 * inicialización, así que se descifra solo con la clave. Quien lo usa traduce los fallos a su catálogo de errores.
 */
public final class CifradoAesGcm {

    private static final String ALGORITMO = "AES/GCM/NoPadding";
    private static final String ALGORITMO_DERIVACION = "SHA-256";
    private static final String ALGORITMO_CLAVE = "AES";
    private static final int TAMANO_IV_BYTES = 12;
    private static final int TAMANO_TAG_BITS = 128;

    private final SecretKeySpec claveAes;
    private final SecureRandom aleatorio = new SecureRandom();

    public CifradoAesGcm(String claveMaestra) throws GeneralSecurityException {
        byte[] derivada = MessageDigest.getInstance(ALGORITMO_DERIVACION)
            .digest(claveMaestra.getBytes(StandardCharsets.UTF_8));
        this.claveAes = new SecretKeySpec(derivada, ALGORITMO_CLAVE);
    }

    public byte[] cifrar(byte[] datosClaros) throws GeneralSecurityException {
        byte[] iv = new byte[TAMANO_IV_BYTES];
        aleatorio.nextBytes(iv);
        byte[] textoCifrado = preparar(Cipher.ENCRYPT_MODE, iv).doFinal(datosClaros);
        byte[] resultado = Arrays.copyOf(iv, iv.length + textoCifrado.length);
        System.arraycopy(textoCifrado, 0, resultado, iv.length, textoCifrado.length);
        return resultado;
    }

    public byte[] descifrar(byte[] datosCifrados) throws GeneralSecurityException {
        byte[] iv = Arrays.copyOfRange(datosCifrados, 0, TAMANO_IV_BYTES);
        return preparar(Cipher.DECRYPT_MODE, iv)
            .doFinal(datosCifrados, TAMANO_IV_BYTES, datosCifrados.length - TAMANO_IV_BYTES);
    }

    private Cipher preparar(int modo, byte[] iv) throws GeneralSecurityException {
        Cipher cifrador = Cipher.getInstance(ALGORITMO);
        cifrador.init(modo, claveAes, new GCMParameterSpec(TAMANO_TAG_BITS, iv));
        return cifrador;
    }
}
