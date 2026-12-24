package com.facturacion.commons.security;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.json.SerializadorJson;

/**
 * Mensaje de {@code facturacion.identidad.recuperacion.v1}: identidad pide a notificacion que envíe el correo de
 * recuperación de contraseña. Lleva el token en claro (solo identidad guarda su hash): viaja por la red interna y se usa
 * una sola vez. JSON con campos simples, para no atar a los servicios a un serializador compartido.
 *
 * @param eventId       identificador único del envío (notificacion lo usa para no mandar dos veces el mismo correo)
 * @param email         correo de la cuenta, al que se envía
 * @param nombres       nombres del titular, para el saludo
 * @param token         token de un solo uso
 * @param vigenciaMinutos cuánto tiempo sirve el token desde que se pidió
 * @param empresa razón social (o RUC) de la empresa que invita a una cuenta recién creada; {@code null} si es una
 *     recuperación de contraseña
 */
public record MensajeRecuperacionPassword(String eventId, String email, String nombres, String token,
        int vigenciaMinutos, String empresa) {

    /** Recuperación de contraseña: no hay empresa que invite. */
    public MensajeRecuperacionPassword(String eventId, String email, String nombres, String token, int vigenciaMinutos) {
        this(eventId, email, nombres, token, vigenciaMinutos, null);
    }

    private static final ObjectMapper MAPPER = new ObjectMapper()
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    public String serializar() {
        return SerializadorJson.serializarAJson(MAPPER, this);
    }

    public static MensajeRecuperacionPassword parsear(String texto) {
        try {
            return MAPPER.readValue(texto, MensajeRecuperacionPassword.class);
        } catch (JsonProcessingException | IllegalArgumentException excepcion) {
            throw new ErrorNegocioException(ErrorComun.MENSAJE_INVALIDO, excepcion.getMessage());
        }
    }
}
