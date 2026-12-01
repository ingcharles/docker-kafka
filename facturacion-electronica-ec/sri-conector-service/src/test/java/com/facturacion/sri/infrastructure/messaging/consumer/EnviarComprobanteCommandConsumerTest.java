package com.facturacion.sri.infrastructure.messaging.consumer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Method;
import java.util.Arrays;

import org.junit.jupiter.api.Test;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.sri.shared.error.SriError;

class EnviarComprobanteCommandConsumerTest {

    private static final String METODO_CONSUMIDOR = "procesarComando";

    @Test
    void testDeberiaRechazarUnComandoNuloAntesDeTocarLaBaseDeDatos() {
        EnviarComprobanteCommandConsumer consumidor = new EnviarComprobanteCommandConsumer(null, null);

        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> consumidor.procesarComando(null).await().indefinitely());

        assertEquals(SriError.COMANDO_ENVIO_INVALIDO, error.getError());
    }

    @Test
    void testDeberiaNoMantenerUnaTransaccionNiUnaSesionAbiertasMientrasEsperaAlSri() throws NoSuchMethodException {
        Method metodo = Arrays.stream(EnviarComprobanteCommandConsumer.class.getDeclaredMethods())
            .filter(candidato -> candidato.getName().equals(METODO_CONSUMIDOR))
            .findFirst()
            .orElseThrow(NoSuchMethodException::new);

        assertFalse(metodo.isAnnotationPresent(WithTransaction.class));
        assertFalse(metodo.isAnnotationPresent(WithSession.class));
    }
}
