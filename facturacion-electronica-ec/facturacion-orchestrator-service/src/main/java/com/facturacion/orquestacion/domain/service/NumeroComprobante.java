package com.facturacion.orquestacion.domain.service;

/**
 * Número visible de un comprobante (establecimiento-punto de emisión-secuencial, p. ej. 001-001-000000128) que lleva
 * su clave de acceso de 49 dígitos: fecha (8), tipo (2), RUC (13), ambiente (1), serie (6), secuencial (9)...
 */
public final class NumeroComprobante {

    private static final int INICIO_SERIE = 24;
    private static final int DIGITOS_ESTABLECIMIENTO = 3;
    private static final int FIN_SERIE = 30;
    private static final int FIN_SECUENCIAL = 39;
    private static final String SEPARADOR = "-";

    private NumeroComprobante() {
    }

    /** {@code null} si la clave no existe o es más corta que la de un comprobante. */
    public static String desdeClaveAcceso(String claveAcceso) {
        if (claveAcceso == null || claveAcceso.length() < FIN_SECUENCIAL) {
            return null;
        }
        return claveAcceso.substring(INICIO_SERIE, INICIO_SERIE + DIGITOS_ESTABLECIMIENTO) + SEPARADOR
            + claveAcceso.substring(INICIO_SERIE + DIGITOS_ESTABLECIMIENTO, FIN_SERIE) + SEPARADOR
            + claveAcceso.substring(FIN_SERIE, FIN_SECUENCIAL);
    }
}
