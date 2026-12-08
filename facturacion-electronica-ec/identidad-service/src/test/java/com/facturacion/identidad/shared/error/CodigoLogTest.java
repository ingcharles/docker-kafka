package com.facturacion.identidad.shared.error;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.error.Mensajes;

/** Garantiza que el enum de códigos de log y mensajes.properties no se desfasan. */
class CodigoLogTest {

    @Test
    void testDeberiaExigirMensajeParaCadaCodigo() {
        for (CodigoLog codigo : CodigoLog.values()) {
            assertTrue(Mensajes.hayClave(codigo.claveMensaje()), codigo + " no tiene clave en mensajes.properties");
            assertFalse(Mensajes.obtenerTexto(codigo).isBlank(), codigo + " tiene mensaje vacío");
        }
    }

    @Test
    void testDeberiaExigirCodigosUnicosConElFormatoDelCatalogo() {
        Set<String> vistos = new HashSet<>();
        for (CodigoLog codigo : CodigoLog.values()) {
            assertTrue(codigo.codigo().matches("[A-Z]{2,4}-[1-5][0-9]{2}"), codigo.codigo());
            assertTrue(vistos.add(codigo.codigo()), "código repetido " + codigo.codigo());
        }
    }
}
