package com.facturacion.inventario.application.service;

import java.time.Instant;
import java.util.function.Function;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.application.dto.MovimientoResumenResponse;
import com.facturacion.inventario.application.dto.SalidaItemResponse;
import com.facturacion.inventario.application.dto.ValoracionInventarioResponse;
import com.facturacion.inventario.application.mapper.ReporteInventarioResponseMapper;
import com.facturacion.inventario.domain.repository.ReporteInventarioRepository;

/**
 * Reportes de solo lectura del inventario de la empresa de la api-key: cuánto vale lo que hay en bodega (existencia por
 * el costo promedio vigente del kardex), qué movimientos hubo en un período y qué productos salen más. Las agregaciones
 * las resuelve {@link ReporteInventarioRepository}.
 */
@ApplicationScoped
public class ReporteInventarioService {

    private final ReporteInventarioRepository repositorio;
    private final ReporteInventarioResponseMapper mapper;

    @Inject
    public ReporteInventarioService(ReporteInventarioRepository repositorio, ReporteInventarioResponseMapper mapper) {
        this.repositorio = repositorio;
        this.mapper = mapper;
    }

    /** Valor de los productos activos (existencia × costo promedio del último movimiento): el total y una página de productos. */
    @WithSession
    public Uni<ValoracionInventarioResponse> valorar(String empresaRuc, int page, int limit) {
        // Una sesión no admite dos consultas a la vez: primero la página y luego el total.
        return repositorio.listarValoracion(empresaRuc, page, limit)
            .chain(pagina -> repositorio.sumarValoracion(empresaRuc)
                .map(total -> new ValoracionInventarioResponse(total, armarPagina(pagina, page, limit, mapper::toResponse))));
    }

    /** Movimientos de kardex del período agrupados por tipo. */
    @WithSession
    public Uni<PaginadoResponse<MovimientoResumenResponse>> resumirMovimientos(String empresaRuc, Instant desde,
            Instant hasta, int page, int limit) {
        return repositorio.resumirMovimientos(empresaRuc, desde, hasta, page, limit)
            .map(resultado -> armarPagina(resultado, page, limit, mapper::toResponse));
    }

    /** Los productos con más salidas (ventas) del período. */
    @WithSession
    public Uni<PaginadoResponse<SalidaItemResponse>> listarSalidas(String empresaRuc, Instant desde, Instant hasta,
            int page, int limit) {
        return repositorio.listarSalidas(empresaRuc, desde, hasta, page, limit)
            .map(resultado -> armarPagina(resultado, page, limit, mapper::toResponse));
    }

    private static <D, T> PaginadoResponse<T> armarPagina(ResultadoPagina<D> resultado, int page, int limit, Function<D, T> convertir) {
        return PaginadoResponse.of(resultado.items().stream().map(convertir).toList(), page, limit, resultado.total());
    }
}
