package com.facturacion.inventario.infrastructure.persistence.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;
import com.facturacion.inventario.domain.model.vo.MovimientoResumen;
import com.facturacion.inventario.domain.model.vo.SalidaItem;
import com.facturacion.inventario.domain.model.vo.ValoracionItem;
import com.facturacion.inventario.domain.repository.ReporteInventarioRepository;

/**
 * Reportes de inventario con HQL sobre las entidades. La valoración toma, por ítem y bodega, el costo promedio del último
 * movimiento del kárdex de esa bodega (cada bodega lleva su propia cadena); un producto sin existencias aparece con cero.
 */
@ApplicationScoped
public class ReporteInventarioRepositoryImpl implements ReporteInventarioRepository {

    private static final String DECIMAL_CERO = "0bd";
    private static final String PARAMETRO_RUC = "ruc";
    private static final String PARAMETRO_DESDE = "desde";
    private static final String PARAMETRO_HASTA = "hasta";

    private static final String VALOR_DE_EXISTENCIA = "coalesce(sum(e.cantidadDisponible * coalesce(k.costoPromedioSaldo, "
        + DECIMAL_CERO + ")), " + DECIMAL_CERO + ")";
    private static final String DE_VALORACION = " from ItemEntity i left join ExistenciaBodegaEntity e on e.itemId = i.id "
        + "left join MovimientoKardexEntity k on k.itemId = i.id and k.bodegaId = e.bodegaId "
        + "where (k.id is null or k.creadoEn = "
        + "(select max(k2.creadoEn) from MovimientoKardexEntity k2 where k2.itemId = i.id and k2.bodegaId = e.bodegaId)) "
        + "and i.ruc = :ruc and i.activo = true and i.tipo = '" + TipoItem.PRODUCTO.name() + "'";
    private static final String DE_MOVIMIENTOS = " from MovimientoKardexEntity k join ItemEntity i on i.id = k.itemId "
        + "where i.ruc = :ruc and k.creadoEn >= :desde and k.creadoEn < :hasta";
    private static final String VALOR_DE_MOVIMIENTO = "coalesce(sum(k.cantidad * k.costoUnitario), " + DECIMAL_CERO + ")";

    private final ConsultasHql consultas;

    @Inject
    public ReporteInventarioRepositoryImpl(ConsultasHql consultas) {
        this.consultas = consultas;
    }

    @Override
    public Uni<ResultadoPagina<ValoracionItem>> listarValoracion(String empresaRuc, int page, int limit) {
        String seleccion = "select new " + ValoracionItem.class.getName() + "(i.id, i.codigoPrincipal, i.descripcion, "
            + "i.unidadMedida, coalesce(sum(e.cantidadDisponible), " + DECIMAL_CERO + "), " + VALOR_DE_EXISTENCIA + ")";
        return consultas.paginarAgrupado(seleccion, DE_VALORACION, " group by i.id, i.codigoPrincipal, i.descripcion, i.unidadMedida",
            " order by " + VALOR_DE_EXISTENCIA + " desc, i.descripcion", "i.id", ValoracionItem.class,
            parametrosDeEmpresa(empresaRuc), page, limit);
    }

    @Override
    public Uni<BigDecimal> sumarValoracion(String empresaRuc) {
        return consultas.buscar("select " + VALOR_DE_EXISTENCIA + DE_VALORACION, BigDecimal.class, parametrosDeEmpresa(empresaRuc));
    }

    @Override
    public Uni<ResultadoPagina<MovimientoResumen>> resumirMovimientos(String empresaRuc, Instant desde, Instant hasta,
            int page, int limit) {
        String seleccion = "select new " + MovimientoResumen.class.getName() + "(k.tipoMovimiento, count(*), "
            + "coalesce(sum(k.cantidad), " + DECIMAL_CERO + "), " + VALOR_DE_MOVIMIENTO + ")";
        return consultas.paginarAgrupado(seleccion, DE_MOVIMIENTOS, " group by k.tipoMovimiento", " order by k.tipoMovimiento",
            "k.tipoMovimiento", MovimientoResumen.class, parametrosDePeriodo(empresaRuc, desde, hasta), page, limit);
    }

    @Override
    public Uni<ResultadoPagina<SalidaItem>> listarSalidas(String empresaRuc, Instant desde, Instant hasta, int page, int limit) {
        String seleccion = "select new " + SalidaItem.class.getName() + "(i.id, i.codigoPrincipal, i.descripcion, "
            + "coalesce(sum(k.cantidad), " + DECIMAL_CERO + "), " + VALOR_DE_MOVIMIENTO + ")";
        String desdeSalidas = DE_MOVIMIENTOS + " and k.tipoMovimiento = '" + TipoMovimientoKardex.SALIDA.name() + "'";
        return consultas.paginarAgrupado(seleccion, desdeSalidas, " group by i.id, i.codigoPrincipal, i.descripcion",
            " order by sum(k.cantidad) desc, i.descripcion", "i.id", SalidaItem.class,
            parametrosDePeriodo(empresaRuc, desde, hasta), page, limit);
    }

    private static Map<String, Object> parametrosDeEmpresa(String empresaRuc) {
        Map<String, Object> parametros = new HashMap<>();
        parametros.put(PARAMETRO_RUC, empresaRuc);
        return parametros;
    }

    private static Map<String, Object> parametrosDePeriodo(String empresaRuc, Instant desde, Instant hasta) {
        Map<String, Object> parametros = parametrosDeEmpresa(empresaRuc);
        parametros.put(PARAMETRO_DESDE, desde);
        parametros.put(PARAMETRO_HASTA, hasta);
        return parametros;
    }
}
