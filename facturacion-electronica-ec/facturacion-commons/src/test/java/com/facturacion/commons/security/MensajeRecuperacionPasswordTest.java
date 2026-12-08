package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

class MensajeRecuperacionPasswordTest {

    @Test
    void testDeberiaSerializarYParsearElMensajeSinPerderCampos() {
        MensajeRecuperacionPassword mensaje = new MensajeRecuperacionPassword("e-1", "ana@mail.com", "Ana", "tok_en-1", 30);

        assertEquals(mensaje, MensajeRecuperacionPassword.parsear(mensaje.serializar()));
    }

    @Test
    void testDeberiaIgnorarCamposDesconocidosParaPoderAgregarMasEnElFuturo() {
        MensajeRecuperacionPassword mensaje = MensajeRecuperacionPassword.parsear(
            "{\"eventId\":\"e\",\"email\":\"a@b.c\",\"nombres\":\"A\",\"token\":\"t\",\"vigenciaMinutos\":5,\"nuevo\":1}");

        assertEquals(5, mensaje.vigenciaMinutos());
    }

    @Test
    void testDeberiaRechazarUnMensajeQueNoEsJson() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class, () -> MensajeRecuperacionPassword.parsear("no es json"));

        assertEquals(ErrorComun.MENSAJE_INVALIDO, error.getCodigo());
    }
}
