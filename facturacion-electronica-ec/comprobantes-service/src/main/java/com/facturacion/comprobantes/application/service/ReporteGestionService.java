package com.facturacion.comprobantes.application.service;

import static com.facturacion.comprobantes.application.service.ReporteService.ESTADOS_AUTORIZADOS;
import static com.facturacion.comprobantes.application.service.ReporteService.ESTADOS_RECHAZADOS;
import static com.facturacion.comprobantes.application.service.ReporteService.armarCondiciones;
import static com.facturacion.comprobantes.application.service.ReporteService.armarLista;
import static com.facturacion.comprobantes.application.service.ReporteService.consultarPagina;
import static com.facturacion.comprobantes.application.service.ReporteService.obtenerDecimal;

import java.math.BigDecimal;
import java.util.List;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.pgclient.PgPool;
import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.PaginadorSql;
import com.facturacion.commons.time.ZonaHoraria;
import com.facturacion.comprobantes.application.dto.ComprobanteObservadoResponse;
import com.facturacion.comprobantes.application.dto.VentaClienteResponse;
import com.facturacion.comprobantes.application.dto.VentaEstablecimientoResponse;
import com.facturacion.comprobantes.application.dto.VentaFormaPagoResponse;
import com.facturacion.comprobantes.application.dto.VentaItemResponse;
import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;

/**
 * Reportes de gestión sobre lo autorizado por el SRI: quién compra (clientes), qué se vende (productos y servicios),
 * cómo se cobra (formas de pago), dónde se vende (establecimientos), la venta neta (facturas y notas de débito menos
 * notas de crédito) y lo que no se pudo autorizar. Igual que {@link ReporteService}: solo lectura, paginados (página
 * de base 0, el total sale de la misma consulta), el SQL lleva el request como parámetros y los valores de enums como
 * literales.
 */
@ApplicationScoped
public class ReporteGestionService {

    private static final String SEGUNDOS_ECUADOR = String.valueOf(ZonaHoraria.ECUADOR.getTotalSeconds());

    private final PgPool pool;

    @Inject
    public ReporteGestionService(PgPool pool) {
        this.pool = pool;
    }

    /** Los compradores con más ventas (facturas por defecto), de mayor a menor importe. */
    public Uni<PaginadoResponse<VentaClienteResponse>> reportarVentasPorCliente(FiltroReporte filtro, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentasPorCliente(conTipoPorDefecto(filtro, TipoComprobante.FACTURA), parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new VentaClienteResponse(
            fila.getString("identificacion"), fila.getString("razon_social"), fila.getLong("cantidad"),
            obtenerDecimal(fila, "subtotal"), obtenerDecimal(fila, "total")));
    }

    /** Los productos y servicios más vendidos (facturas por defecto), por valor sin impuestos. */
    public Uni<PaginadoResponse<VentaItemResponse>> reportarVentasPorItem(FiltroReporte filtro, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentasPorItem(conTipoPorDefecto(filtro, TipoComprobante.FACTURA), parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new VentaItemResponse(fila.getString("codigo"),
            fila.getString("descripcion"), obtenerDecimal(fila, "cantidad"), obtenerDecimal(fila, "total"),
            fila.getLong("comprobantes")));
    }

    public Uni<PaginadoResponse<VentaFormaPagoResponse>> reportarVentasPorFormaPago(FiltroReporte filtro, int page,
            int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentasPorFormaPago(conTipoPorDefecto(filtro, TipoComprobante.FACTURA), parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new VentaFormaPagoResponse(
            fila.getString("forma_pago"), fila.getString("descripcion"), fila.getLong("comprobantes"),
            obtenerDecimal(fila, "total")));
    }

    public Uni<PaginadoResponse<VentaEstablecimientoResponse>> reportarVentasPorEstablecimiento(FiltroReporte filtro,
            int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentasPorEstablecimiento(conTipoPorDefecto(filtro, TipoComprobante.FACTURA), parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new VentaEstablecimientoResponse(
            fila.getString("establecimiento"), fila.getString("punto_emision"), fila.getLong("cantidad"),
            obtenerDecimal(fila, "subtotal"), obtenerDecimal(fila, "total")));
    }

    /** Facturas y notas de débito suman; notas de crédito restan. */
    public Uni<PaginadoResponse<VentaNetaResponse>> reportarVentasNetas(FiltroReporte filtro,
            AgrupacionReporte agrupacion, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentasNetas(filtro, agrupacion, parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> armarVentaNeta(fila.getString("periodo"),
            obtenerDecimal(fila, "facturas"), obtenerDecimal(fila, "debitos"), obtenerDecimal(fila, "creditos")));
    }

    /** Lo rechazado o que no llegó a autorizarse en el período, el más reciente primero. */
    public Uni<PaginadoResponse<ComprobanteObservadoResponse>> reportarObservados(FiltroReporte filtro, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlObservados(filtro, parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new ComprobanteObservadoResponse(
            fila.getUUID("id"), fila.getString("tipo_comprobante"), fila.getString("numero"),
            fila.getOffsetDateTime("fecha_emision").toInstant(), fila.getString("estado"), fila.getString("motivo_rechazo"),
            fila.getString("comprador_razon_social"), obtenerDecimal(fila, "total")));
    }

    static VentaNetaResponse armarVentaNeta(String periodo, BigDecimal facturas, BigDecimal debitos, BigDecimal creditos) {
        return new VentaNetaResponse(periodo, facturas, debitos, creditos, facturas.add(debitos).subtract(creditos));
    }

    private static FiltroReporte conTipoPorDefecto(FiltroReporte filtro, TipoComprobante tipo) {
        return filtro.tipo() != null ? filtro : new FiltroReporte(filtro.empresaRuc(), filtro.desde(), filtro.hasta(),
            filtro.establecimiento(), filtro.puntoEmision(), tipo);
    }

    static String armarSqlVentasPorCliente(FiltroReporte filtro, Tuple parametros) {
        String condiciones = armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros);
        return "select c.comprador_identificacion as identificacion, max(c.comprador_razon_social) as razon_social, "
            + "count(*) as cantidad, coalesce(sum(c.subtotal_sin_impuestos), 0)::text as subtotal, "
            + "coalesce(sum(c.importe_total), 0)::text as total" + PaginadorSql.SELECT_TOTAL + " from comprobante c "
            + condiciones + " group by c.comprador_identificacion "
            + "order by sum(c.importe_total) desc, c.comprador_identificacion";
    }

    static String armarSqlVentasPorItem(FiltroReporte filtro, Tuple parametros) {
        String condiciones = armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros);
        return "select d.codigo_principal as codigo, max(d.descripcion) as descripcion, "
            + "coalesce(sum(d.cantidad), 0)::text as cantidad, coalesce(sum(d.precio_total_sin_impuesto), 0)::text as total, "
            + "count(distinct c.id) as comprobantes" + PaginadorSql.SELECT_TOTAL
            + " from detalle_comprobante d join comprobante c on c.id = d.comprobante_id " + condiciones
            + " group by d.codigo_principal order by sum(d.precio_total_sin_impuesto) desc, d.codigo_principal";
    }

    static String armarSqlVentasPorFormaPago(FiltroReporte filtro, Tuple parametros) {
        return "select p.forma_pago as forma_pago, max(fp.descripcion) as descripcion, count(distinct c.id) as comprobantes, "
            + "coalesce(sum(p.total), 0)::text as total" + PaginadorSql.SELECT_TOTAL
            + " from comprobante_pago p join comprobante c on c.id = p.comprobante_id "
            + "left join forma_pago fp on fp.codigo = p.forma_pago "
            + armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros)
            + " group by p.forma_pago order by sum(p.total) desc, p.forma_pago";
    }

    static String armarSqlVentasPorEstablecimiento(FiltroReporte filtro, Tuple parametros) {
        return "select c.establecimiento as establecimiento, c.punto_emision as punto_emision, count(*) as cantidad, "
            + "coalesce(sum(c.subtotal_sin_impuestos), 0)::text as subtotal, coalesce(sum(c.importe_total), 0)::text as total"
            + PaginadorSql.SELECT_TOTAL + " from comprobante c " + armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros)
            + " group by c.establecimiento, c.punto_emision order by c.establecimiento, c.punto_emision";
    }

    static String armarSqlVentasNetas(FiltroReporte filtro, AgrupacionReporte agrupacion, Tuple parametros) {
        String fechaEcuador = "(c.fecha_emision + interval '" + SEGUNDOS_ECUADOR + " seconds')";
        String periodo = "to_char(date_trunc('" + agrupacion.truncado() + "', " + fechaEcuador + "), '"
            + agrupacion.formato() + "')";
        List<String> tipos = List.of(TipoComprobante.FACTURA.name(), TipoComprobante.NOTA_DEBITO.name(),
            TipoComprobante.NOTA_CREDITO.name());
        return "select " + periodo + " as periodo, " + sumarTipo(TipoComprobante.FACTURA, "facturas") + ", "
            + sumarTipo(TipoComprobante.NOTA_DEBITO, "debitos") + ", " + sumarTipo(TipoComprobante.NOTA_CREDITO, "creditos")
            + PaginadorSql.SELECT_TOTAL + " from comprobante c " + armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros)
            + " and c.tipo_comprobante in " + armarLista(tipos) + " group by 1 order by 1";
    }

    private static String sumarTipo(TipoComprobante tipo, String alias) {
        return "coalesce(sum(case when c.tipo_comprobante = '" + tipo.name() + "' then c.importe_total end), 0)::text as "
            + alias;
    }

    static String armarSqlObservados(FiltroReporte filtro, Tuple parametros) {
        return "select c.id as id, c.tipo_comprobante as tipo_comprobante, "
            + "c.establecimiento || '-' || c.punto_emision || '-' || c.secuencial as numero, c.fecha_emision as fecha_emision, "
            + "c.estado as estado, c.motivo_rechazo as motivo_rechazo, c.comprador_razon_social as comprador_razon_social, "
            + "c.importe_total::text as total" + PaginadorSql.SELECT_TOTAL + " from comprobante c "
            + armarCondiciones(filtro, ESTADOS_RECHAZADOS, parametros) + " order by c.fecha_emision desc, c.id";
    }
}
