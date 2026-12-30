package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;

import org.junit.jupiter.api.Test;

class CifradoAesGcmTest {

    private static final byte[] DATOS = "secreto".getBytes(StandardCharsets.UTF_8);

    @Test
    void testDeberiaDevolverLoCifradoConLaMismaClaveYUsarUnVectorNuevoCadaVez() throws GeneralSecurityException {
        CifradoAesGcm cifrado = new CifradoAesGcm("clave");

        assertArrayEquals(DATOS, cifrado.descifrar(cifrado.cifrar(DATOS)));
        assertFalse(Arrays.equals(cifrado.cifrar(DATOS), cifrado.cifrar(DATOS)));
    }

    @Test
    void testDeberiaRechazarOtraClave() throws GeneralSecurityException {
        byte[] cifrados = new CifradoAesGcm("clave").cifrar(DATOS);
        CifradoAesGcm otra = new CifradoAesGcm("otra");

        assertThrows(GeneralSecurityException.class, () -> otra.descifrar(cifrados));
    }
}
