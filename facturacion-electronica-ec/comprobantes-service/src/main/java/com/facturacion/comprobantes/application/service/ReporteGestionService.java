package com.facturacion.comprobantes.application.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.comprobantes.application.dto.ComprobanteObservadoResponse;
import com.facturacion.comprobantes.application.dto.VentaClienteResponse;
import com.facturacion.comprobantes.application.dto.VentaEstablecimientoResponse;
import com.facturacion.comprobantes.application.dto.VentaFormaPagoResponse;
import com.facturacion.comprobantes.application.dto.VentaItemResponse;
import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.application.mapper.ReporteResponseMapper;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.domain.repository.ReporteRepository;

/**
 * Reportes de gestión sobre lo autorizado por el SRI: quién compra (clientes), qué se vende (productos y servicios),
 * cómo se cobra (formas de pago), dónde se vende (establecimientos), la venta neta (facturas y notas de débito menos
 * notas de crédito) y lo que no se pudo autorizar. Igual que {@link ReporteService}: solo lectura y paginados (página
 * de base 0); cada consulta la resuelve {@link ReporteRepository}.
 */
@ApplicationScoped
public class ReporteGestionService {

    private final ReporteRepository repositorio;
    private final ReporteResponseMapper mapper;

    @Inject
    public ReporteGestionService(ReporteRepository repositorio, ReporteResponseMapper mapper) {
        this.repositorio = repositorio;
        this.mapper = mapper;
    }

    /** Los compradores con más ventas (facturas por defecto), de mayor a menor importe. */
    @WithSession
    public Uni<PaginadoResponse<VentaClienteResponse>> reportarVentasPorCliente(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarVentasPorCliente(filtro, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }

    /** Los productos y servicios más vendidos (facturas por defecto), por valor sin impuestos. */
    @WithSession
    public Uni<PaginadoResponse<VentaItemResponse>> reportarVentasPorItem(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarVentasPorItem(filtro, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }

    @WithSession
    public Uni<PaginadoResponse<VentaFormaPagoResponse>> reportarVentasPorFormaPago(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarVentasPorFormaPago(filtro, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }

    @WithSession
    public Uni<PaginadoResponse<VentaEstablecimientoResponse>> reportarVentasPorEstablecimiento(FiltroReporte filtro,
            int page, int limit) {
        return repositorio.listarVentasPorEstablecimiento(filtro, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }

    /** Facturas y notas de débito suman; notas de crédito restan. */
    @WithSession
    public Uni<PaginadoResponse<VentaNetaResponse>> reportarVentasNetas(FiltroReporte filtro, AgrupacionReporte agrupacion,
            int page, int limit) {
        return repositorio.listarVentasNetas(filtro, agrupacion, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }

    /** Lo rechazado o que no llegó a autorizarse en el período, el más reciente primero. */
    @WithSession
    public Uni<PaginadoResponse<ComprobanteObservadoResponse>> reportarObservados(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarObservados(filtro, page, limit)
            .map(resultado -> ReporteService.armarPagina(resultado, page, limit, mapper::toResponse));
    }
}
