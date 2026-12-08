package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.pgclient.PgPool;
import io.vertx.mutiny.sqlclient.Row;
import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.PaginadorSql;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.commons.time.ZonaHoraria;
import com.facturacion.comprobantes.application.dto.EstadoConteoResponse;
import com.facturacion.comprobantes.application.dto.ImpuestoReporteResponse;
import com.facturacion.comprobantes.application.dto.ResumenResponse;
import com.facturacion.comprobantes.application.dto.RetencionReporteResponse;
import com.facturacion.comprobantes.application.dto.VentaPeriodoResponse;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;

/**
 * Reportes de la empresa de la api-key (ventas por período, impuestos por tarifa, retenciones emitidas) y el resumen del
 * panel de inicio. Solo cuenta lo que el SRI autorizó (AUTORIZADO y NOTIFICADO): un comprobante rechazado, pendiente o
 * anulado no entra. Las fechas y los días son de Ecuador. Son agregaciones de solo lectura sobre las tablas de este
 * servicio; todo el SQL se arma aquí con parámetros (nada del request va concatenado, salvo los valores de enums).
 * <p>
 * No incluye el ATS (anexo transaccional simplificado): es un XML con reglas propias del SRI y queda fuera de este alcance.
 */
@ApplicationScoped
public class ReporteService {

    static final List<String> ESTADOS_AUTORIZADOS = List.of(EstadoComprobante.AUTORIZADO.name(),
        EstadoComprobante.NOTIFICADO.name());
    static final List<String> ESTADOS_RECHAZADOS = List.of(EstadoComprobante.NO_AUTORIZADO.name(),
        EstadoComprobante.FIRMA_FALLIDA.name(), EstadoComprobante.STOCK_INSUFICIENTE.name());
    private static final List<String> ESTADOS_PENDIENTES = List.of(EstadoComprobante.BORRADOR.name(),
        EstadoComprobante.FIRMADO.name());
    /** Tipos que suman al reporte de impuestos; la nota de crédito resta. */
    private static final List<String> TIPOS_DE_IMPUESTOS = List.of(TipoComprobante.FACTURA.name(),
        TipoComprobante.NOTA_DEBITO.name(), TipoComprobante.NOTA_CREDITO.name());
    private static final String SEGUNDOS_ECUADOR = String.valueOf(ZonaHoraria.ECUADOR.getTotalSeconds());

    private final PgPool pool;

    @Inject
    public ReporteService(PgPool pool) {
        this.pool = pool;
    }

    /** Ventas autorizadas agrupadas por día o mes; sin {@code tipo} en el filtro, solo facturas. */
    public Uni<PaginadoResponse<VentaPeriodoResponse>> reportarVentas(FiltroReporte filtro, AgrupacionReporte agrupacion,
            int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlVentas(filtro, agrupacion, parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new VentaPeriodoResponse(fila.getString("periodo"),
            fila.getLong("cantidad"), obtenerDecimal(fila, "subtotal"), obtenerDecimal(fila, "descuento"),
            obtenerDecimal(fila, "total")));
    }

    public Uni<PaginadoResponse<ImpuestoReporteResponse>> reportarImpuestos(FiltroReporte filtro, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlImpuestos(filtro, parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new ImpuestoReporteResponse(fila.getString("codigo"),
            fila.getString("codigo_porcentaje"), obtenerDecimal(fila, "tarifa"), obtenerDecimal(fila, "base"),
            obtenerDecimal(fila, "valor"), fila.getLong("comprobantes")));
    }

    public Uni<PaginadoResponse<RetencionReporteResponse>> reportarRetenciones(FiltroReporte filtro, int page, int limit) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlRetenciones(filtro, parametros);
        return consultarPagina(pool, sql, parametros, page, limit, fila -> new RetencionReporteResponse(fila.getString("codigo"),
            fila.getString("codigo_retencion"), obtenerDecimal(fila, "porcentaje"), obtenerDecimal(fila, "base"),
            obtenerDecimal(fila, "valor"), fila.getLong("comprobantes")));
    }

    /**
     * Ejecuta una consulta de reporte ya armada (con {@link PaginadorSql#SELECT_TOTAL} en su {@code select}) y devuelve
     * solo la página pedida; el total sale de la primera fila.
     */
    static <T> Uni<PaginadoResponse<T>> consultarPagina(PgPool pool, String sql, Tuple parametros, int page, int limit,
            Function<Row, T> convertir) {
        String paginado = sql + PaginadorSql.armarLimite(parametros.size() + 1);
        parametros.addInteger(limit);
        parametros.addInteger(PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(paginado).execute(parametros).map(filas -> {
            List<T> items = new ArrayList<>();
            long total = 0;
            for (Row fila : filas) {
                total = fila.getLong(PaginadorSql.COLUMNA_TOTAL);
                items.add(convertir.apply(fila));
            }
            return PaginadoResponse.of(items, page, limit, total);
        });
    }

    /** Conteo por estado de todo lo emitido en el período (cualquier tipo de comprobante) y los totales del panel. */
    public Uni<ResumenResponse>
 resumir(FiltroReporte filtro, LocalDate desde, LocalDate hasta) {
        Tuple parametros = Tuple.tuple();
        String sql = armarSqlResumen(filtro, parametros);
        return pool.preparedQuery(sql).execute(parametros).map(filas -> {
            List<EstadoConteoResponse> porEstado = new ArrayList<>();
            filas.forEach(fila -> porEstado.add(new EstadoConteoResponse(fila.getString("estado"), fila.getLong("cantidad"),
                obtenerDecimal(fila, "total"))));
            return armarResumen(desde, hasta, porEstado);
        });
    }

    static ResumenResponse armarResumen(LocalDate desde, LocalDate hasta, List<EstadoConteoResponse> porEstado) {
        long total = porEstado.stream().mapToLong(EstadoConteoResponse::cantidad).sum();
        long autorizados = sumarCantidad(porEstado, ESTADOS_AUTORIZADOS);
        BigDecimal importe = porEstado.stream().filter(conteo -> ESTADOS_AUTORIZADOS.contains(conteo.estado()))
            .map(EstadoConteoResponse::importeTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ResumenResponse(desde, hasta, total, autorizados, sumarCantidad(porEstado, ESTADOS_RECHAZADOS),
            sumarCantidad(porEstado, ESTADOS_PENDIENTES), sumarCantidad(porEstado, List.of(EstadoComprobante.ANULADO.name())),
            importe, porEstado);
    }

    private static long sumarCantidad(List<EstadoConteoResponse> porEstado, List<String> estados) {
        return porEstado.stream().filter(conteo -> estados.contains(conteo.estado()))
            .mapToLong(EstadoConteoResponse::cantidad).sum();
    }

    static String armarSqlVentas(FiltroReporte filtro, AgrupacionReporte agrupacion, Tuple parametros) {
        String fechaEcuador = "(c.fecha_emision + interval '" + SEGUNDOS_ECUADOR + " seconds')";
        String periodo = "to_char(date_trunc('" + agrupacion.truncado() + "', " + fechaEcuador + "), '"
            + agrupacion.formato() + "')";
        FiltroReporte conTipo = filtro.tipo() == null ? new FiltroReporte(filtro.empresaRuc(), filtro.desde(),
            filtro.hasta(), filtro.establecimiento(), filtro.puntoEmision(), TipoComprobante.FACTURA) : filtro;
        return "select " + periodo + " as periodo, count(*) as cantidad, "
            + "coalesce(sum(c.subtotal_sin_impuestos), 0)::text as subtotal, coalesce(sum(c.total_descuento), 0)::text as descuento, "
            + "coalesce(sum(c.importe_total), 0)::text as total" + PaginadorSql.SELECT_TOTAL + " from comprobante c "
            + armarCondiciones(conTipo, ESTADOS_AUTORIZADOS, parametros) + " group by 1 order by 1";
    }

    static String armarSqlImpuestos(FiltroReporte filtro, Tuple parametros) {
        String signo = "case when c.tipo_comprobante = '" + TipoComprobante.NOTA_CREDITO.name() + "' then -1 else 1 end";
        String condiciones = armarCondiciones(filtro, ESTADOS_AUTORIZADOS, parametros);
        String tipos = filtro.tipo() == null ? " and c.tipo_comprobante in " + armarLista(TIPOS_DE_IMPUESTOS) : "";
        return "select di.codigo as codigo, di.codigo_porcentaje as codigo_porcentaje, di.tarifa::text as tarifa, "
            + "coalesce(sum(di.base_imponible * (" + signo + ")), 0)::text as base, "
            + "coalesce(sum(di.valor * (" + signo + ")), 0)::text as valor, count(distinct c.id) as comprobantes" + PaginadorSql.SELECT_TOTAL + " "
            + "from detalle_impuesto di join detalle_comprobante d on d.id = di.detalle_id "
            + "join comprobante c on c.id = d.comprobante_id " + condiciones + tipos
            + " and di.codigo_retencion is null group by di.codigo, di.codigo_porcentaje, di.tarifa "
            + "order by di.codigo, di.codigo_porcentaje, di.tarifa";
    }

    static String armarSqlRetenciones(FiltroReporte filtro, Tuple parametros) {
        FiltroReporte retenciones = new FiltroReporte(filtro.empresaRuc(), filtro.desde(), filtro.hasta(),
            filtro.establecimiento(), filtro.puntoEmision(), TipoComprobante.RETENCION);
        return "select di.codigo as codigo, di.codigo_retencion as codigo_retencion, di.tarifa::text as porcentaje, "
            + "coalesce(sum(di.base_imponible), 0)::text as base, coalesce(sum(di.valor), 0)::text as valor, "
            + "count(distinct c.id) as comprobantes" + PaginadorSql.SELECT_TOTAL + " from detalle_impuesto di "
            + "join detalle_comprobante d on d.id = di.detalle_id join comprobante c on c.id = d.comprobante_id "
            + armarCondiciones(retenciones, ESTADOS_AUTORIZADOS, parametros)
            + " and di.codigo_retencion is not null group by di.codigo, di.codigo_retencion, di.tarifa "
            + "order by di.codigo, di.codigo_retencion, di.tarifa";
    }

    static String armarSqlResumen(FiltroReporte filtro, Tuple parametros) {
        return "select c.estado as estado, count(*) as cantidad, coalesce(sum(c.importe_total), 0)::text as total "
            + "from comprobante c " + armarCondiciones(filtro, null, parametros) + " group by c.estado order by c.estado";
    }

    /**
     * {@code where} común: empresa, rango de fechas de emisión, alcance y, si se pide, tipo y estados. Los estados y el
     * tipo salen de enums (nunca del request), así que van como literales; lo demás, como parámetros.
     */
    static String armarCondiciones(FiltroReporte filtro, List<String> estados, Tuple parametros) {
        StringBuilder where = new StringBuilder(" where c.empresa_ruc = $1 and c.fecha_emision >= $2::timestamptz "
            + "and c.fecha_emision < $3::timestamptz");
        parametros.addString(filtro.empresaRuc());
        parametros.addOffsetDateTime(filtro.desde().atOffset(ZoneOffset.UTC));
        parametros.addOffsetDateTime(filtro.hasta().atOffset(ZoneOffset.UTC));
        if (filtro.establecimiento() != null) {
            parametros.addString(filtro.establecimiento());
            where.append(" and c.establecimiento = $").append(parametros.size());
        }
        if (filtro.puntoEmision() != null) {
            parametros.addString(filtro.puntoEmision());
            where.append(" and c.punto_emision = $").append(parametros.size());
        }
        if (filtro.tipo() != null) {
            where.append(" and c.tipo_comprobante = '").append(filtro.tipo().name()).append('\'');
        }
        if (estados != null) {
            where.append(" and c.estado in ").append(armarLista(estados));
        }
        return where.toString();
    }

    static String armarLista(List<String> valores) {
        return valores.stream().map(valor -> "'" + valor + "'").collect(Collectors.joining(", ", "(", ")"));
    }

    static BigDecimal obtenerDecimal(Row fila, String columna) {
        String texto = fila.getString(columna);
        return texto == null ? BigDecimal.ZERO : new BigDecimal(texto);
    }

    /** Rango de un día o más en hora de Ecuador: {@code hasta} es el último día incluido. */
    public static FiltroReporte armarFiltro(String empresaRuc, LocalDate desde, LocalDate hasta, String establecimiento,
            String puntoEmision, TipoComprobante tipo) {
        return new FiltroReporte(empresaRuc, FechasSri.obtenerInicioDelDia(desde),
            FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), establecimiento, puntoEmision, tipo);
    }
}
