package com.facturacion.comprobantes.infrastructure.rest;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.lang.reflect.Parameter;
import java.util.ArrayList;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;

import org.junit.jupiter.api.Test;

class CuerpoObligatorioResourceTest {

    private static final List<Class<?>> RECURSOS = List.of(ComprobanteResource.class, ClienteResource.class);

    @Test
    void testDeberiaExigirElCuerpoEnTodoEndpointQueLoValida() {
        List<String> sinNotNull = new ArrayList<>();
        for (Class<?> recurso : RECURSOS) {
            for (Method metodo : recurso.getDeclaredMethods()) {
                boolean escribe = metodo.isAnnotationPresent(POST.class) || metodo.isAnnotationPresent(PUT.class)
                    || metodo.isAnnotationPresent(PATCH.class);
                if (!escribe) {
                    continue;
                }
                for (Parameter parametro : metodo.getParameters()) {
                    if (parametro.isAnnotationPresent(Valid.class) && !parametro.isAnnotationPresent(NotNull.class)) {
                        sinNotNull.add(recurso.getSimpleName() + "." + metodo.getName());
                    }
                }
            }
        }
        assertTrue(sinNotNull.isEmpty(), "Cuerpo sin @NotNull (un cuerpo vacío daría 500 en vez de 400): " + sinNotNull);
    }
}
