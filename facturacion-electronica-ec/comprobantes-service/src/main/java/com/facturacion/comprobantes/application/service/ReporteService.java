package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.function.Function;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.EstadoConteoResponse;
import com.facturacion.comprobantes.application.dto.ImpuestoReporteResponse;
import com.facturacion.comprobantes.application.dto.ResumenResponse;
import com.facturacion.comprobantes.application.dto.RetencionReporteResponse;
import com.facturacion.comprobantes.application.dto.VentaPeriodoResponse;
import com.facturacion.comprobantes.application.mapper.ReporteResponseMapper;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.domain.repository.ReporteRepository;

/**
 * Reportes de la empresa de la api-key (ventas por período, impuestos por tarifa, retenciones emitidas) y el resumen del
 * panel de inicio. Solo cuenta lo que el SRI autorizó (AUTORIZADO y NOTIFICADO): un comprobante rechazado, pendiente o
 * anulado no entra. Las fechas y los días son de Ecuador. Son agregaciones de solo lectura que resuelve
 * {@link ReporteRepository}.
 * <p>
 * No incluye el ATS (anexo transaccional simplificado): es un XML con reglas propias del SRI y queda fuera de este alcance.
 */
@ApplicationScoped
public class ReporteService {

    private final ReporteRepository repositorio;
    private final ReporteResponseMapper mapper;

    @Inject
    public ReporteService(ReporteRepository repositorio, ReporteResponseMapper mapper) {
        this.repositorio = repositorio;
        this.mapper = mapper;
    }

    /** Ventas autorizadas agrupadas por día o mes; sin {@code tipo} en el filtro, solo facturas. */
    @WithSession
    public Uni<PaginadoResponse<VentaPeriodoResponse>> reportarVentas(FiltroReporte filtro, AgrupacionReporte agrupacion,
            int page, int limit) {
        return repositorio.listarVentasPorPeriodo(filtro, agrupacion, page, limit)
            .map(resultado -> armarPagina(resultado, page, limit, mapper::toResponse));
    }

    @WithSession
    public Uni<PaginadoResponse<ImpuestoReporteResponse>> reportarImpuestos(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarImpuestos(filtro, page, limit)
            .map(resultado -> armarPagina(resultado, page, limit, mapper::toResponse));
    }

    @WithSession
    public Uni<PaginadoResponse<RetencionReporteResponse>> reportarRetenciones(FiltroReporte filtro, int page, int limit) {
        return repositorio.listarRetenciones(filtro, page, limit)
            .map(resultado -> armarPagina(resultado, page, limit, mapper::toResponse));
    }

    /** Conteo por estado de todo lo emitido en el período (cualquier tipo de comprobante) y los totales del panel. */
    @WithSession
    public Uni<ResumenResponse> resumir(FiltroReporte filtro, LocalDate desde, LocalDate hasta) {
        return repositorio.contarPorEstado(filtro)
            .map(conteos -> armarResumen(desde, hasta, conteos.stream().map(mapper::toResponse).toList()));
    }

    static <D, T> PaginadoResponse<T> armarPagina(ResultadoPagina<D> resultado, int page, int limit, Function<D, T> convertir) {
        return PaginadoResponse.of(resultado.items().stream().map(convertir).toList(), page, limit, resultado.total());
    }

    static ResumenResponse armarResumen(LocalDate desde, LocalDate hasta, List<EstadoConteoResponse> porEstado) {
        long total = porEstado.stream().mapToLong(EstadoConteoResponse::cantidad).sum();
        List<String> autorizados = nombres(EstadoComprobante.obtenerEstadosAutorizados());
        BigDecimal importe = porEstado.stream().filter(conteo -> autorizados.contains(conteo.estado()))
            .map(EstadoConteoResponse::importeTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ResumenResponse(desde, hasta, total, sumarCantidad(porEstado, autorizados),
            sumarCantidad(porEstado, nombres(EstadoComprobante.obtenerEstadosRechazados())),
            sumarCantidad(porEstado, nombres(EstadoComprobante.obtenerEstadosPendientes())),
            sumarCantidad(porEstado, List.of(EstadoComprobante.ANULADO.name())), importe, porEstado);
    }

    private static List<String> nombres(List<EstadoComprobante> estados) {
        return estados.stream().map(Enum::name).toList();
    }

    private static long sumarCantidad(List<EstadoConteoResponse> porEstado, List<String> estados) {
        return porEstado.stream().filter(conteo -> estados.contains(conteo.estado()))
            .mapToLong(EstadoConteoResponse::cantidad).sum();
    }

    /** Rango de un día o más en hora de Ecuador: {@code hasta} es el último día incluido. */
    public static FiltroReporte armarFiltro(String empresaRuc, LocalDate desde, LocalDate hasta, String establecimiento,
            String puntoEmision, TipoComprobante tipo) {
        return new FiltroReporte(empresaRuc, FechasSri.obtenerInicioDelDia(desde),
            FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), establecimiento, puntoEmision, tipo);
    }
}
