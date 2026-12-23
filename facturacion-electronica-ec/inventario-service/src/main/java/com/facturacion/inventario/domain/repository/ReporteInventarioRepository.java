package com.facturacion.inventario.domain.repository;

import java.math.BigDecimal;
import java.time.Instant;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.vo.MovimientoResumen;
import com.facturacion.inventario.domain.model.vo.SalidaItem;
import com.facturacion.inventario.domain.model.vo.ValoracionItem;

/**
 * Agregaciones de solo lectura del inventario de una empresa; la base agrupa, ordena y corta la página (de base 0).
 */
public interface ReporteInventarioRepository {

    /** Productos activos con su existencia y su valor, de mayor a menor valor. */
    Uni<ResultadoPagina<ValoracionItem>> listarValoracion(String empresaRuc, int page, int limit);

    /** Lo que valen todos los productos activos (no solo la página). */
    Uni<BigDecimal> sumarValoracion(String empresaRuc);

    Uni<ResultadoPagina<MovimientoResumen>> resumirMovimientos(String empresaRuc, Instant desde, Instant hasta, int page, int limit);

    /** Los productos con más salidas del período. */
    Uni<ResultadoPagina<SalidaItem>> listarSalidas(String empresaRuc, Instant desde, Instant hasta, int page, int limit);
}
