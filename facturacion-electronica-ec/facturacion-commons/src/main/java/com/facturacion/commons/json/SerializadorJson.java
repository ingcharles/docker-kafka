package com.facturacion.commons.json;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorInternoException;

/**
 * Convierte un mensaje a JSON para el outbox. Que un objeto del propio código no se pueda serializar es una falla de
 * programación o de infraestructura, no del cliente: se lanza {@code ErrorInternoException}, que deja el detalle con su
 * causa en el log {@code GEN-403} y responde solo el texto genérico.
 */
public final class SerializadorJson {

    private SerializadorJson() {
    }

    public static String serializarAJson(ObjectMapper objectMapper, Object valor) {
        try {
            return objectMapper.writeValueAsString(valor);
        } catch (JsonProcessingException excepcion) {
            throw new ErrorInternoException(excepcion, ErrorComun.PAYLOAD_NO_SERIALIZABLE);
        }
    }
}
