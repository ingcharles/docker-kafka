package com.facturacion.comprobantes.domain.repository;

import java.time.Instant;
import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.vo.ComprobanteObservado;
import com.facturacion.comprobantes.domain.model.vo.ConteoEstado;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoAgrupado;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoDeControl;
import com.facturacion.comprobantes.domain.model.vo.RetencionAgrupada;
import com.facturacion.comprobantes.domain.model.vo.TotalControl;
import com.facturacion.comprobantes.domain.model.vo.VentaCliente;
import com.facturacion.comprobantes.domain.model.vo.VentaEstablecimiento;
import com.facturacion.comprobantes.domain.model.vo.VentaFormaPago;
import com.facturacion.comprobantes.domain.model.vo.VentaItem;
import com.facturacion.comprobantes.domain.model.vo.VentaNetaPeriodo;
import com.facturacion.comprobantes.domain.model.vo.VentaPeriodo;

/**
 * Agregaciones de solo lectura sobre los comprobantes de una empresa. Cada consulta la resuelve la base (agrupa, ordena y
 * corta la página allí); las páginas son de base 0 y el total es el de todas las filas. Los reportes de ventas e
 * impuestos cuentan solo lo que el SRI autorizó; los días y meses son de Ecuador.
 */
public interface ReporteRepository {

    /** Ventas autorizadas por día o mes; sin {@code tipo} en el filtro, solo facturas. */
    Uni<ResultadoPagina<VentaPeriodo>> listarVentasPorPeriodo(FiltroReporte filtro, AgrupacionReporte agrupacion, int page, int limit);

    /** Facturas y notas de débito autorizadas y notas de crédito autorizadas, por día o mes. */
    Uni<ResultadoPagina<VentaNetaPeriodo>> listarVentasNetas(FiltroReporte filtro, AgrupacionReporte agrupacion, int page, int limit);

    Uni<ResultadoPagina<ImpuestoAgrupado>> listarImpuestos(FiltroReporte filtro, int page, int limit);

    Uni<ResultadoPagina<RetencionAgrupada>> listarRetenciones(FiltroReporte filtro, int page, int limit);

    /** De mayor a menor importe; sin {@code tipo} en el filtro, solo facturas. */
    Uni<ResultadoPagina<VentaCliente>> listarVentasPorCliente(FiltroReporte filtro, int page, int limit);

    /** Por valor sin impuestos, de mayor a menor; sin {@code tipo} en el filtro, solo facturas. */
    Uni<ResultadoPagina<VentaItem>> listarVentasPorItem(FiltroReporte filtro, int page, int limit);

    Uni<ResultadoPagina<VentaFormaPago>> listarVentasPorFormaPago(FiltroReporte filtro, int page, int limit);

    Uni<ResultadoPagina<VentaEstablecimiento>> listarVentasPorEstablecimiento(FiltroReporte filtro, int page, int limit);

    /** Lo rechazado o sin autorizar del período, el más reciente primero. */
    Uni<ResultadoPagina<ComprobanteObservado>> listarObservados(FiltroReporte filtro, int page, int limit);

    /** Cuántos comprobantes hay por estado en el período (cualquier tipo, salvo que el filtro pida uno). */
    Uni<List<ConteoEstado>> contarPorEstado(FiltroReporte filtro);

    /** Totales del control contable de todas las empresas entre {@code desde} (incluido) y {@code hasta} (excluido). */
    Uni<List<TotalControl>> sumarTotalesDeControl(Instant desde, Instant hasta);

    Uni<List<ImpuestoDeControl>> sumarImpuestosDeControl(Instant desde, Instant hasta);
}
