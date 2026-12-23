package com.facturacion.comprobantes.application.service;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.repository.ReporteRepository;

/** Doble de {@link ReporteRepository}: contesta lo mismo a toda consulta y anota cuáles le hicieron. */
final class ReporteRepositorioDoble {

    final List<String> consultas = new ArrayList<>();
    private final Object respuesta;

    ReporteRepositorioDoble(Object respuesta) {
        this.respuesta = respuesta;
    }

    ReporteRepository crear() {
        return (ReporteRepository) Proxy.newProxyInstance(ReporteRepository.class.getClassLoader(),
            new Class<?>[] {ReporteRepository.class}, (proxy, metodo, argumentos) -> {
                consultas.add(metodo.getName());
                return Uni.createFrom().item(respuesta);
            });
    }
}
