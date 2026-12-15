package com.facturacion.inventario.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.pgclient.PgPool;
import io.vertx.mutiny.sqlclient.Row;
import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.PaginadorSql;
import com.facturacion.inventario.application.dto.MovimientoResumenResponse;
import com.facturacion.inventario.application.dto.SalidaItemResponse;
import com.facturacion.inventario.application.dto.ValoracionInventarioResponse;
import com.facturacion.inventario.application.dto.ValoracionItemResponse;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;

/**
 * Reportes de solo lectura del inventario de la empresa de la api-key: cuánto vale lo que hay en bodega (existencia por
 * el costo promedio vigente del kardex), qué movimientos hubo en un período y qué productos salen más. Son agregaciones
 * directas sobre las tablas de este servicio; el request va como parámetros y los valores de enums como literales.
 */
@ApplicationScoped
public class ReporteInventarioService {

    private final PgPool pool;

    @Inject
    public ReporteInventarioService(PgPool pool) {
        this.pool = pool;
    }

    /** Valor de los productos activos (existencia × costo promedio del último movimiento): el total y una página de productos. */
    public Uni<ValoracionInventarioResponse> valorar(String empresaRuc, int page, int limit) {
        Tuple parametros = Tuple.of(empresaRuc);
        BigDecimal[] valorTotal = {BigDecimal.ZERO};
        return consultarPagina(armarSqlValoracion(), parametros, page, limit, fila -> {
            valorTotal[0] = obtenerDecimal(fila, "valor_general");
            return new ValoracionItemResponse(fila.getUUID("id"), fila.getString("codigo_principal"),
                fila.getString("descripcion"), fila.getString("unidad_medida"), obtenerDecimal(fila, "cantidad"),
                obtenerDecimal(fila, "costo"), obtenerDecimal(fila, "valor"));
        }).map(pagina -> new ValoracionInventarioResponse(valorTotal[0], pagina));
    }

    /** Movimientos de kardex del período agrupados por tipo. */
    public Uni<PaginadoResponse<MovimientoResumenResponse>> resumirMovimientos(String empresaRuc, Instant desde,
            Instant hasta, int page, int limit) {
        Tuple parametros = Tuple.of(empresaRuc, desde.atOffset(ZoneOffset.UTC), hasta.atOffset(ZoneOffset.UTC));
        return consultarPagina(armarSqlMovimientos(), parametros, page, limit, fila -> new MovimientoResumenResponse(
            fila.getString("tipo_movimiento"), fila.getLong("movimientos"), obtenerDecimal(fila, "cantidad"),
            obtenerDecimal(fila, "valor")));
    }

    /** Los productos con más salidas (ventas) del período. */
    public Uni<PaginadoResponse<SalidaItemResponse>> listarSalidas(String empresaRuc, Instant desde, Instant hasta,
            int page, int limit) {
        Tuple parametros = Tuple.of(empresaRuc, desde.atOffset(ZoneOffset.UTC), hasta.atOffset(ZoneOffset.UTC));
        return consultarPagina(armarSqlSalidas(), parametros, page, limit, fila -> new SalidaItemResponse(fila.getUUID("id"),
            fila.getString("codigo_principal"), fila.getString("descripcion"), obtenerDecimal(fila, "cantidad"),
            obtenerDecimal(fila, "valor")));
    }

    /** Ejecuta la consulta (con {@link PaginadorSql#SELECT_TOTAL} en su select) y devuelve solo la página pedida. */
    private <T> Uni<PaginadoResponse<T>> consultarPagina(String sql, Tuple parametros, int page, int limit,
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

    /**
     * Valoración por ítem: la existencia de cada bodega a su último costo promedio en esa bodega (cada bodega lleva su
     * propia cadena de kárdex), sumadas por ítem. Un producto sin existencias en ninguna bodega aparece con cero.
     */
    static String armarSqlValoracion() {
        return "select i.id as id, i.codigo_principal as codigo_principal, i.descripcion as descripcion, "
            + "i.unidad_medida as unidad_medida, coalesce(sum(e.cantidad_disponible), 0)::text as cantidad, "
            + "(coalesce(sum(e.cantidad_disponible * coalesce(m.costo_promedio_saldo, 0)), 0) "
            + "/ nullif(sum(e.cantidad_disponible), 0))::numeric(19,6)::text as costo, "
            + "coalesce(sum(e.cantidad_disponible * coalesce(m.costo_promedio_saldo, 0)), 0)::text as valor, "
            + "(sum(coalesce(sum(e.cantidad_disponible * coalesce(m.costo_promedio_saldo, 0)), 0)) over ())::text as valor_general"
            + PaginadorSql.SELECT_TOTAL + " "
            + "from item i left join existencia_bodega e on e.item_id = i.id "
            + "left join lateral (select k.costo_promedio_saldo from movimiento_kardex k "
            + "where k.item_id = i.id and k.bodega_id = e.bodega_id order by k.creado_en desc limit 1) m on true "
            + "where i.ruc = $1 and i.activo and i.tipo = '" + TipoItem.PRODUCTO.name() + "' "
            + "group by i.id, i.codigo_principal, i.descripcion, i.unidad_medida "
            + "order by coalesce(sum(e.cantidad_disponible * coalesce(m.costo_promedio_saldo, 0)), 0) desc, i.descripcion";
    }

    static String armarSqlMovimientos() {
        return "select k.tipo_movimiento as tipo_movimiento, count(*) as movimientos, "
            + "coalesce(sum(k.cantidad), 0)::text as cantidad, coalesce(sum(k.cantidad * k.costo_unitario), 0)::text as valor" + PaginadorSql.SELECT_TOTAL + " "
            + "from movimiento_kardex k join item i on i.id = k.item_id "
            + "where i.ruc = $1 and k.creado_en >= $2::timestamptz and k.creado_en < $3::timestamptz "
            + "group by k.tipo_movimiento order by k.tipo_movimiento";
    }

    static String armarSqlSalidas() {
        return "select i.id as id, i.codigo_principal as codigo_principal, i.descripcion as descripcion, "
            + "coalesce(sum(k.cantidad), 0)::text as cantidad, coalesce(sum(k.cantidad * k.costo_unitario), 0)::text as valor" + PaginadorSql.SELECT_TOTAL + " "
            + "from movimiento_kardex k join item i on i.id = k.item_id "
            + "where i.ruc = $1 and k.creado_en >= $2::timestamptz and k.creado_en < $3::timestamptz "
            + "and k.tipo_movimiento = '" + TipoMovimientoKardex.SALIDA.name() + "' "
            + "group by i.id, i.codigo_principal, i.descripcion order by sum(k.cantidad) desc, i.descripcion";
    }

    private static BigDecimal obtenerDecimal(Row fila, String columna) {
        String texto = fila.getString(columna);
        return texto == null ? BigDecimal.ZERO : new BigDecimal(texto);
    }
}
