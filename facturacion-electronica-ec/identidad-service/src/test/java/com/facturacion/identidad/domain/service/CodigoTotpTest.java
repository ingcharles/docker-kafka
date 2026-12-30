package com.facturacion.identidad.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import org.junit.jupiter.api.Test;

class CodigoTotpTest {

    /** Secreto de los vectores de prueba de la RFC 6238 (SHA-1). */
    private static final byte[] SECRETO = "12345678901234567890".getBytes(StandardCharsets.US_ASCII);
    private static final Instant AHORA = Instant.ofEpochSecond(1_111_111_109L);
    private static final int TOLERANCIA = 1;

    @Test
    void testDeberiaDarLosCodigosDeLaRfc6238() {
        assertEquals("94287082", CodigoTotp.calcularCodigo(SECRETO, CodigoTotp.calcularPaso(Instant.ofEpochSecond(59)), 8));
        assertEquals("07081804", CodigoTotp.calcularCodigo(SECRETO, CodigoTotp.calcularPaso(AHORA), 8));
        assertEquals("89005924", CodigoTotp.calcularCodigo(SECRETO, CodigoTotp.calcularPaso(Instant.ofEpochSecond(1_234_567_890L)), 8));
    }

    @Test
    void testDeberiaCodificarEnBase32ComoLaRfc4648() {
        assertEquals("MZXW6YTBOI", CodigoTotp.convertirABase32("foobar".getBytes(StandardCharsets.US_ASCII)));
    }

    @Test
    void testDeberiaAceptarElCodigoDelPasoVecinoYRechazarElLejano() {
        long actual = CodigoTotp.calcularPaso(AHORA);

        assertEquals(actual - 1, CodigoTotp.buscarPaso(SECRETO, calcular(actual - 1), AHORA, TOLERANCIA, null).getAsLong());
        assertTrue(CodigoTotp.buscarPaso(SECRETO, calcular(actual - 2), AHORA, TOLERANCIA, null).isEmpty());
    }

    @Test
    void testDeberiaRechazarUnCodigoYaUsado() {
        long actual = CodigoTotp.calcularPaso(AHORA);

        assertTrue(CodigoTotp.buscarPaso(SECRETO, calcular(actual), AHORA, TOLERANCIA, actual).isEmpty());
    }

    @Test
    void testDeberiaArmarLaDireccionQueLeeLaAplicacion() {
        String uri = CodigoTotp.armarUri("Facturación SRI", "ana@ejemplo.com", SECRETO);

        assertTrue(uri.startsWith("otpauth://totp/Facturaci%C3%B3n%20SRI:ana%40ejemplo.com?secret=GEZDGNBVGY3TQOJQ"));
        assertTrue(uri.endsWith("&digits=6&period=30"));
    }

    @Test
    void testDeberiaGenerarCodigosDeRecuperacionDistintosQueNoImporteComoSeEscriban() {
        String codigo = CodigoTotp.generarCodigoDeRecuperacion();

        assertFalse(codigo.equals(CodigoTotp.generarCodigoDeRecuperacion()));
        assertEquals(19, codigo.length());
        assertEquals(CodigoTotp.normalizar(codigo), CodigoTotp.normalizar(" " + codigo.toLowerCase().replace('-', ' ')));
    }

    private static String calcular(long paso) {
        return CodigoTotp.calcularCodigo(SECRETO, paso, CodigoTotp.DIGITOS);
    }
}
