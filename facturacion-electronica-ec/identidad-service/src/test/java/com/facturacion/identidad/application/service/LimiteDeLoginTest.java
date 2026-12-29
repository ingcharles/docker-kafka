package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.LimiteExcedidoException;
import com.facturacion.commons.limite.ContadorDeUso;
import com.facturacion.commons.limite.Limite;
import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.commons.limite.Uso;

class LimiteDeLoginTest {

    private static final int MAXIMO = 3;
    private static final int MAXIMO_POR_ORIGEN = 10;
    private static final String ORIGEN = "10.0.0.7";
    private static final String CORREO = "ana@x.com";

    private final Map<String, Integer> usos = new HashMap<>();
    private final List<String> claves = new ArrayList<>();
    private int verificaciones;

    private final LimiteDeLogin limite = new LimiteDeLogin(new LimitadorDeUso(new ContadorDeUso() {
        @Override
        public Uni<Uso> consumir(String clave, Duration ventana) {
            claves.add(clave);
            return Uni.createFrom().item(new Uso(usos.merge(clave, 1, Integer::sum), 60));
        }

        @Override
        public Uni<Void> reiniciar(String clave) {
            usos.remove(clave);
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Long> purgarAnterioresA(Instant limite) {
            return Uni.createFrom().item(0L);
        }
    }, (operacion, ruc) -> Uni.createFrom().item(Optional.of(new Limite(
            OperacionLimitada.LOGIN_POR_ORIGEN.equals(operacion) ? MAXIMO_POR_ORIGEN : MAXIMO, 0,
            Duration.ofMinutes(15))))));

    private String intentar(String correo, boolean claveCorrecta) {
        Supplier<Uni<String>> iniciarSesion = () -> {
            verificaciones++;
            return claveCorrecta ? Uni.createFrom().item("token")
                : Uni.createFrom().failure(new IllegalStateException("credenciales"));
        };
        return limite.proteger(correo, ORIGEN, iniciarSesion).await().indefinitely();
    }

    private void fallar(String correo, int veces) {
        for (int indice = 0; indice < veces; indice++) {
            assertThrows(IllegalStateException.class, () -> intentar(correo, false));
        }
    }

    @Test
    void testDeberiaRechazarSinVerificarLaClaveAlAgotarLosIntentos() {
        fallar(CORREO, MAXIMO);

        assertThrows(LimiteExcedidoException.class, () -> intentar(CORREO, true));
        assertEquals(MAXIMO, verificaciones);
    }

    @Test
    void testDeberiaVolverACeroCuandoElInicioDeSesionEntra() {
        fallar(CORREO, MAXIMO - 1);
        intentar(CORREO, true);

        fallar(CORREO, MAXIMO);
    }

    @Test
    void testDeberiaContarComoLaMismaCuentaElCorreoConMayusculasOEspacios() {
        fallar(CORREO, MAXIMO);

        assertThrows(LimiteExcedidoException.class, () -> intentar("  ANA@X.com ", true));
    }

    @Test
    void testDeberiaGuardarSoloLaHuellaDelCorreo() {
        fallar(CORREO, 1);

        assertFalse(claves.stream().anyMatch(clave -> clave.contains(CORREO)));
    }

    @Test
    void testDeberiaFrenarUnaDireccionQuePruebaMuchasCuentas() {
        for (int indice = 0; indice < MAXIMO_POR_ORIGEN; indice++) {
            fallar("cuenta" + indice + "@x.com", 1);
        }

        assertThrows(LimiteExcedidoException.class, () -> intentar("otra@x.com", true));
        assertEquals(MAXIMO_POR_ORIGEN, verificaciones);
    }
}
