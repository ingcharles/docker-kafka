package com.facturacion.commons.json;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Map;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorInternoException;

class SerializadorJsonTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void testDeberiaSerializarUnObjetoAJson() {
        assertEquals("{\"a\":1}", SerializadorJson.serializarAJson(objectMapper, Map.of("a", 1)));
    }

    @Test
    void testDeberiaLanzarUnErrorInternoSiElObjetoNoSePuedeSerializar() {
        Object conCiclo = new Object() {
            @SuppressWarnings("unused")
            public Object getYo() {
                return this;
            }
        };

        ErrorInternoException excepcion = assertThrows(ErrorInternoException.class,
            () -> SerializadorJson.serializarAJson(objectMapper, conCiclo));

        assertEquals(ErrorComun.PAYLOAD_NO_SERIALIZABLE, excepcion.getError());
    }
}
