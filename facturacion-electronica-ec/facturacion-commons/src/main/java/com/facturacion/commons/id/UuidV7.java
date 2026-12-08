package com.facturacion.commons.id;

import java.security.SecureRandom;
import java.util.UUID;

/**
 * Generador de UUID versión 7 (RFC 9562): los 48 bits altos son los milisegundos desde 1970, así que los identificadores
 * nuevos quedan al final del índice de la llave primaria en vez de repartirse al azar como los de la versión 4. Eso evita
 * partir páginas del índice al insertar y deja ordenar por id en el orden de creación (con milisegundos de resolución).
 * Los demás bits son aleatorios, por lo que el id no revela nada más que la hora de creación.
 */
public final class UuidV7 {

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private static final int BITS_VERSION = 0x7000;
    private static final long MASCARA_VERSION = 0xF000L;
    private static final long MASCARA_12_BITS = 0x0FFFL;
    private static final long VARIANTE_RFC = 0x8000000000000000L;
    private static final long MASCARA_62_BITS = 0x3FFFFFFFFFFFFFFFL;
    private static final int DESPLAZAMIENTO_TIEMPO = 16;

    private UuidV7() {
    }

    /** Un identificador nuevo con la hora actual. */
    public static UUID generar() {
        return generar(System.currentTimeMillis());
    }

    /** Un identificador nuevo con los milisegundos indicados (para pruebas). */
    public static UUID generar(long milisegundos) {
        long azar = ALEATORIO.nextLong();
        long altos = (milisegundos << DESPLAZAMIENTO_TIEMPO) | BITS_VERSION | (azar & MASCARA_12_BITS);
        long bajos = VARIANTE_RFC | (ALEATORIO.nextLong() & MASCARA_62_BITS);
        return new UUID(altos, bajos);
    }

    /** Los milisegundos que lleva incrustados un UUID v7. */
    public static long extraerMilisegundos(UUID id) {
        return id.getMostSignificantBits() >>> DESPLAZAMIENTO_TIEMPO;
    }

    /** {@code true} si el UUID es de versión 7 y variante RFC. */
    public static boolean esV7(UUID id) {
        return id.version() == 7 && id.variant() == 2 && (id.getMostSignificantBits() & MASCARA_VERSION) == BITS_VERSION;
    }
}
