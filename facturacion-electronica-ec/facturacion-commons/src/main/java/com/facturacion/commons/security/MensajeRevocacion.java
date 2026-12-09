package com.facturacion.commons.security;

import java.time.Instant;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

/**
 * Contenido del mensaje de {@code facturacion.apikey.revocaciones.v1}: texto plano {@code jti|vencimientoEnSegundos}
 * (clave Kafka = jti, para que el tópico se pueda compactar). Texto y no JSON para no atar a todos los servicios a un
 * serializador compartido por dos campos.
 */
public record MensajeRevocacion(String jti, Instant venceEn) {

    private static final char SEPARADOR = '|';
    private static final String MOTIVO_VACIO = "revocación vacía";
    private static final String MOTIVO_MAL_FORMADO = "se esperaba jti|vencimientoEnSegundos";
    private static final String MOTIVO_VENCIMIENTO_INVALIDO = "el vencimiento no es un número de segundos";

    public String serializar() {
        return jti + SEPARADOR + venceEn.getEpochSecond();
    }

    public static MensajeRevocacion parsear(String texto) {
        if (texto == null) {
            throw new ErrorNegocioException(ErrorComun.MENSAJE_INVALIDO, MOTIVO_VACIO);
        }
        int corte = texto.lastIndexOf(SEPARADOR);
        if (corte <= 0 || corte == texto.length() - 1) {
            throw new ErrorNegocioException(ErrorComun.MENSAJE_INVALIDO, MOTIVO_MAL_FORMADO);
        }
        try {
            return new MensajeRevocacion(texto.substring(0, corte),
                Instant.ofEpochSecond(Long.parseLong(texto.substring(corte + 1))));
        } catch (NumberFormatException excepcion) {
            throw new ErrorNegocioException(ErrorComun.MENSAJE_INVALIDO, MOTIVO_VENCIMIENTO_INVALIDO);
        }
    }
}
