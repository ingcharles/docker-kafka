package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.application.dto.ValoracionInventarioResponse;
import com.facturacion.inventario.application.mapper.ReporteInventarioResponseMapperImpl;
import com.facturacion.inventario.domain.model.vo.ValoracionItem;
import com.facturacion.inventario.domain.repository.ReporteInventarioRepository;
import com.facturacion.inventario.infrastructure.rest.ReporteInventarioResource;
import com.facturacion.inventario.shared.error.CodigoError;

/** La valoración con un repositorio doble y la validación del rango. */
class ReporteInventarioServiceTest {

    private static final String RUC = "1722039953001";

    /** Repositorio doble: la valoración devuelve una sola fila y el total fijo que se le diga. */
    private static ReporteInventarioRepository repositorio(BigDecimal total, ValoracionItem fila) {
        return (ReporteInventarioRepository) Proxy.newProxyInstance(ReporteInventarioRepository.class.getClassLoader(),
            new Class<?>[] {ReporteInventarioRepository.class}, (proxy, metodo, argumentos) -> switch (metodo.getName()) {
                case "listarValoracion" -> Uni.createFrom().item(new ResultadoPagina<>(List.of(fila), 9));
                case "sumarValoracion" -> Uni.createFrom().item(total);
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
    }

    @Test
    void testDeberiaValorarConElTotalDeTodosLosProductosYElCostoPromedioPonderado() {
        ValoracionItem fila = new ValoracionItem(UUID.randomUUID(), "A-1", "Arroz", "UNIDAD", new BigDecimal("10"),
            new BigDecimal("25.00"));
        ReporteInventarioService servicio = new ReporteInventarioService(repositorio(new BigDecimal("340.50"), fila),
            new ReporteInventarioResponseMapperImpl());

        ValoracionInventarioResponse valoracion = servicio.valorar(RUC, 0, 1).await().indefinitely();

        assertEquals(new BigDecimal("340.50"), valoracion.valorTotal());
        assertEquals(9, valoracion.items().getTotal());
        assertEquals(new BigDecimal("2.500000"), valoracion.items().getItems().get(0).costoPromedio());
    }

    @Test
    void testDeberiaDarCostoCeroAUnProductoSinExistencias() {
        ValoracionItem vacio = new ValoracionItem(UUID.randomUUID(), "B-1", "Sin stock", "UNIDAD", BigDecimal.ZERO, BigDecimal.ZERO);

        assertEquals(BigDecimal.ZERO, vacio.calcularCostoPromedio());
    }

    @Test
    void testDeberiaAceptarUnRangoDeHastaUnAnoYRechazarElResto() {
        LocalDate desde = LocalDate.of(2026, 1, 1);

        assertDoesNotThrow(() -> ReporteInventarioResource.validarRango(desde, desde.plusDays(365)));
        ErrorNegocioException largo = assertThrows(ErrorNegocioException.class,
            () -> ReporteInventarioResource.validarRango(desde, desde.plusDays(366)));
        assertEquals(CodigoError.REPORTE_RANGO_INVALIDO, largo.getCodigo());
        assertThrows(ErrorNegocioException.class, () -> ReporteInventarioResource.validarRango(desde.plusDays(1), desde));
        assertThrows(ErrorNegocioException.class, () -> ReporteInventarioResource.validarRango(null, desde));
    }
}
