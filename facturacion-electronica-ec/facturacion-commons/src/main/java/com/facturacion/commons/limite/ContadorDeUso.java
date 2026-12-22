package com.facturacion.commons.limite;

import java.time.Duration;
import java.time.Instant;

import io.smallrye.mutiny.Uni;

/**
 * Contador compartido por todas las réplicas de un servicio. Cada servicio con límites lo implementa sobre su tabla
 * {@code limite_uso}: commons no accede a ninguna base.
 */
public interface ContadorDeUso {

    /**
     * Suma un uso a la clave y devuelve lo acumulado en su ventana, en una sola operación atómica y en una transacción
     * propia: lo consumido queda aunque la operación de negocio falle o haga rollback.
     */
    Uni<Uso> consumir(String clave, Duration ventana);

    /** Olvida lo consumido por la clave. */
    Uni<Void> reiniciar(String clave);

    /** Borra los contadores que empezaron antes de {@code limite}; devuelve cuántos borró. */
    Uni<Long> purgarAnterioresA(Instant limite);
}
