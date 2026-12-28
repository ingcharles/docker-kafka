package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.commons.time.ZonaHoraria;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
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
import com.facturacion.comprobantes.domain.repository.ReporteRepository;

/**
 * Reportes con HQL sobre las entidades (una sola consulta por reporte, sin consultas por fila): las uniones son joins de
 * entidad y cada fila se proyecta directo a su objeto de valor. Lo que viene del request (empresa, fechas, alcance) va
 * siempre como parámetro; en el texto solo hay nombres de entidades y campos y los valores de enums. El día o mes se
 * toma en la hora de Ecuador.
 */
@ApplicationScoped
public class ReporteRepositoryImpl implements ReporteRepository {

    private static final String DECIMAL_CERO = "0bd";

    private static final String PARAMETRO_RUC = "ruc";
    private static final String PARAMETRO_DESDE = "desde";
    private static final String PARAMETRO_HASTA = "hasta";
    private static final String PARAMETRO_ESTABLECIMIENTO = "establecimiento";
    private static final String PARAMETRO_PUNTO = "punto";
    private static final String PARAMETRO_TIPO = "tipo";
    private static final String PARAMETRO_TIPOS = "tipos";
    private static final String PARAMETRO_ESTADOS = "estados";

    private static final String DONDE_BASE = " where c.empresaRuc = :ruc and c.fechaEmision >= :desde and c.fechaEmision < :hasta";
    private static final String DONDE_ALCANCE_ESTABLECIMIENTO = " and c.establecimiento = :establecimiento";
    private static final String DONDE_ALCANCE_PUNTO = " and c.puntoEmision = :punto";
    private static final String DONDE_TIPO = " and c.tipoComprobante = :tipo";
    private static final String DONDE_TIPOS = " and c.tipoComprobante in :tipos";
    private static final String DONDE_ESTADOS = " and c.estado in :estados";

    private static final String DE_COMPROBANTE = " from ComprobanteEntity c";
    private static final String DE_IMPUESTO = " from DetalleImpuestoEntity di join di.detalle d join d.comprobante c";
    private static final String DE_DETALLE = " from DetalleComprobanteEntity d join d.comprobante c";
    private static final String DE_PAGO = " from ComprobantePagoEntity p join p.comprobante c "
        + "left join FormaPagoEntity fp on fp.codigo = p.formaPago";

    private static final String SUMA_SUBTOTAL = "coalesce(sum(c.subtotalSinImpuestos), " + DECIMAL_CERO + ")";
    private static final String SUMA_IMPORTE = "coalesce(sum(c.importeTotal), " + DECIMAL_CERO + ")";

    /** {@code true} cuando el comprobante está anulado: separa lo anulado de lo emitido en el control contable. */
    private static final String ES_ANULADO = "case when c.estado = '" + EstadoComprobante.ANULADO.name()
        + "' then true else false end";
    private static final String ESTADOS_DE_CONTROL_DONDE = " where c.fechaEmision >= :desde and c.fechaEmision < :hasta"
        + " and c.estado in :estados and c.tipoComprobante <> '" + TipoComprobante.GUIA_REMISION.name() + "'";

    private final ConsultasHql consultas;

    @Inject
    public ReporteRepositoryImpl(ConsultasHql consultas) {
        this.consultas = consultas;
    }

    @Override
    public Uni<ResultadoPagina<VentaPeriodo>> listarVentasPorPeriodo(FiltroReporte filtro, AgrupacionReporte agrupacion,
            int page, int limit) {
        FiltroReporte conTipo = conTipoPorDefecto(filtro, TipoComprobante.FACTURA);
        Map<String, Object> parametros = new HashMap<>();
        String periodo = expresionPeriodo(agrupacion);
        String donde = armarCondiciones(conTipo, EstadoComprobante.obtenerEstadosAutorizados(), parametros);
        String seleccion = "select new " + VentaPeriodo.class.getName() + "(" + periodo + ", count(*), " + SUMA_SUBTOTAL
            + ", coalesce(sum(c.totalDescuento), " + DECIMAL_CERO + "), " + SUMA_IMPORTE + ")";
        return consultas.paginarAgrupado(seleccion, DE_COMPROBANTE + donde, " group by " + periodo, " order by " + periodo + " desc",
            periodo, VentaPeriodo.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<VentaNetaPeriodo>> listarVentasNetas(FiltroReporte filtro, AgrupacionReporte agrupacion,
            int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String periodo = expresionPeriodo(agrupacion);
        String donde = armarCondiciones(filtro, EstadoComprobante.obtenerEstadosAutorizados(), parametros)
            + DONDE_TIPOS;
        parametros.put(PARAMETRO_TIPOS, List.of(TipoComprobante.FACTURA.name(), TipoComprobante.NOTA_DEBITO.name(),
            TipoComprobante.NOTA_CREDITO.name()));
        String seleccion = "select new " + VentaNetaPeriodo.class.getName() + "(" + periodo + ", "
            + sumarTipo(TipoComprobante.FACTURA) + ", " + sumarTipo(TipoComprobante.NOTA_DEBITO) + ", "
            + sumarTipo(TipoComprobante.NOTA_CREDITO) + ")";
        return consultas.paginarAgrupado(seleccion, DE_COMPROBANTE + donde, " group by " + periodo, " order by " + periodo + " desc",
            periodo, VentaNetaPeriodo.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<ImpuestoAgrupado>> listarImpuestos(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(filtro, EstadoComprobante.obtenerEstadosAutorizados(), parametros)
            + " and di.codigoRetencion is null";
        if (filtro.tipo() == null) {
            donde += DONDE_TIPOS;
            parametros.put(PARAMETRO_TIPOS, List.of(TipoComprobante.FACTURA.name(), TipoComprobante.NOTA_DEBITO.name(),
                TipoComprobante.NOTA_CREDITO.name()));
        }
        String signo = "case when c.tipoComprobante = '" + TipoComprobante.NOTA_CREDITO.name() + "' then -1 else 1 end";
        String seleccion = "select new " + ImpuestoAgrupado.class.getName() + "(di.codigo, di.codigoPorcentaje, di.tarifa, "
            + "coalesce(sum(di.baseImponible * (" + signo + ")), " + DECIMAL_CERO + "), coalesce(sum(di.valor * (" + signo
            + ")), " + DECIMAL_CERO + "), count(distinct c.id))";
        String clave = "concat(di.codigo, '|', coalesce(di.codigoPorcentaje, ''), '|', cast(di.tarifa as String))";
        return consultas.paginarAgrupado(seleccion, DE_IMPUESTO + donde, " group by di.codigo, di.codigoPorcentaje, di.tarifa",
            " order by di.codigo, di.codigoPorcentaje, di.tarifa", clave, ImpuestoAgrupado.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<RetencionAgrupada>> listarRetenciones(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        FiltroReporte retenciones = new FiltroReporte(filtro.empresaRuc(), filtro.desde(), filtro.hasta(),
            filtro.establecimiento(), filtro.puntoEmision(), TipoComprobante.RETENCION);
        String donde = armarCondiciones(retenciones, EstadoComprobante.obtenerEstadosAutorizados(), parametros)
            + " and di.codigoRetencion is not null";
        String seleccion = "select new " + RetencionAgrupada.class.getName() + "(di.codigo, di.codigoRetencion, di.tarifa, "
            + "coalesce(sum(di.baseImponible), " + DECIMAL_CERO + "), coalesce(sum(di.valor), " + DECIMAL_CERO
            + "), count(distinct c.id))";
        String clave = "concat(di.codigo, '|', di.codigoRetencion, '|', cast(di.tarifa as String))";
        return consultas.paginarAgrupado(seleccion, DE_IMPUESTO + donde, " group by di.codigo, di.codigoRetencion, di.tarifa",
            " order by di.codigo, di.codigoRetencion, di.tarifa", clave, RetencionAgrupada.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<VentaCliente>> listarVentasPorCliente(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(conTipoPorDefecto(filtro, TipoComprobante.FACTURA),
            EstadoComprobante.obtenerEstadosAutorizados(), parametros);
        String seleccion = "select new " + VentaCliente.class.getName() + "(c.compradorIdentificacion, "
            + "max(c.compradorRazonSocial), count(*), " + SUMA_SUBTOTAL + ", " + SUMA_IMPORTE + ")";
        return consultas.paginarAgrupado(seleccion, DE_COMPROBANTE + donde, " group by c.compradorIdentificacion",
            " order by sum(c.importeTotal) desc, c.compradorIdentificacion", "c.compradorIdentificacion", VentaCliente.class,
            parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<VentaItem>> listarVentasPorItem(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(conTipoPorDefecto(filtro, TipoComprobante.FACTURA),
            EstadoComprobante.obtenerEstadosAutorizados(), parametros);
        String seleccion = "select new " + VentaItem.class.getName() + "(d.codigoPrincipal, max(d.descripcion), "
            + "coalesce(sum(d.cantidad), " + DECIMAL_CERO + "), coalesce(sum(d.precioTotalSinImpuesto), " + DECIMAL_CERO
            + "), count(distinct c.id))";
        return consultas.paginarAgrupado(seleccion, DE_DETALLE + donde, " group by d.codigoPrincipal",
            " order by sum(d.precioTotalSinImpuesto) desc, d.codigoPrincipal", "d.codigoPrincipal", VentaItem.class,
            parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<VentaFormaPago>> listarVentasPorFormaPago(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(conTipoPorDefecto(filtro, TipoComprobante.FACTURA),
            EstadoComprobante.obtenerEstadosAutorizados(), parametros);
        String seleccion = "select new " + VentaFormaPago.class.getName() + "(p.formaPago, max(fp.descripcion), "
            + "count(distinct c.id), coalesce(sum(p.total), " + DECIMAL_CERO + "))";
        return consultas.paginarAgrupado(seleccion, DE_PAGO + donde, " group by p.formaPago",
            " order by sum(p.total) desc, p.formaPago", "p.formaPago", VentaFormaPago.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<VentaEstablecimiento>> listarVentasPorEstablecimiento(FiltroReporte filtro, int page,
            int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(conTipoPorDefecto(filtro, TipoComprobante.FACTURA),
            EstadoComprobante.obtenerEstadosAutorizados(), parametros);
        String seleccion = "select new " + VentaEstablecimiento.class.getName() + "(c.establecimiento, c.puntoEmision, "
            + "count(*), " + SUMA_SUBTOTAL + ", " + SUMA_IMPORTE + ")";
        return consultas.paginarAgrupado(seleccion, DE_COMPROBANTE + donde, " group by c.establecimiento, c.puntoEmision",
            " order by c.establecimiento, c.puntoEmision", "concat(c.establecimiento, '-', c.puntoEmision)",
            VentaEstablecimiento.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<ComprobanteObservado>> listarObservados(FiltroReporte filtro, int page, int limit) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(filtro, EstadoComprobante.obtenerEstadosRechazados(), parametros);
        String seleccion = "select new " + ComprobanteObservado.class.getName() + "(c.id, c.tipoComprobante, "
            + "concat(c.establecimiento, '-', c.puntoEmision, '-', c.secuencial), c.fechaEmision, c.estado, "
            + "c.motivoRechazo, c.compradorRazonSocial, c.importeTotal)";
        return consultas.paginar(seleccion, DE_COMPROBANTE + donde, " order by c.creadoEn desc, c.id desc",
            ComprobanteObservado.class, parametros, page, limit);
    }

    @Override
    public Uni<List<ConteoEstado>> contarPorEstado(FiltroReporte filtro) {
        Map<String, Object> parametros = new HashMap<>();
        String donde = armarCondiciones(filtro, null, parametros);
        String hql = "select new " + ConteoEstado.class.getName() + "(c.estado, count(*), " + SUMA_IMPORTE + ")"
            + DE_COMPROBANTE + donde + " group by c.estado order by c.estado";
        return consultas.listar(hql, ConteoEstado.class, parametros);
    }

    @Override
    public Uni<List<TotalControl>> sumarTotalesDeControl(Instant desde, Instant hasta) {
        String hql = "select new " + TotalControl.class.getName() + "(c.empresaRuc, c.tipoComprobante, c.ambiente, "
            + ES_ANULADO + ", count(*), " + SUMA_SUBTOTAL + ", " + SUMA_IMPORTE + ")" + DE_COMPROBANTE
            + ESTADOS_DE_CONTROL_DONDE + " group by c.empresaRuc, c.tipoComprobante, c.ambiente, " + ES_ANULADO
            + " order by c.empresaRuc, c.tipoComprobante, c.ambiente";
        return consultas.listar(hql, TotalControl.class, armarParametrosDeControl(desde, hasta));
    }

    @Override
    public Uni<List<ImpuestoDeControl>> sumarImpuestosDeControl(Instant desde, Instant hasta) {
        String codigoPorcentaje = "coalesce(di.codigoRetencion, di.codigoPorcentaje)";
        String hql = "select new " + ImpuestoDeControl.class.getName() + "(c.empresaRuc, c.tipoComprobante, c.ambiente, "
            + ES_ANULADO + ", di.codigo, " + codigoPorcentaje + ", coalesce(sum(di.baseImponible), " + DECIMAL_CERO
            + "), coalesce(sum(di.valor), " + DECIMAL_CERO + "))" + DE_IMPUESTO + ESTADOS_DE_CONTROL_DONDE
            + " group by c.empresaRuc, c.tipoComprobante, c.ambiente, " + ES_ANULADO + ", di.codigo, " + codigoPorcentaje
            + " order by c.empresaRuc, c.tipoComprobante, c.ambiente, di.codigo";
        return consultas.listar(hql, ImpuestoDeControl.class, armarParametrosDeControl(desde, hasta));
    }

    private static Map<String, Object> armarParametrosDeControl(Instant desde, Instant hasta) {
        Map<String, Object> parametros = new HashMap<>();
        parametros.put(PARAMETRO_DESDE, desde);
        parametros.put(PARAMETRO_HASTA, hasta);
        parametros.put(PARAMETRO_ESTADOS, EstadoComprobante.obtenerEstadosContables().stream().map(Enum::name).toList());
        return parametros;
    }

    /** Día o mes (texto) de la emisión en hora de Ecuador; el mismo texto sirve para agrupar, ordenar y contar. */
    private static String expresionPeriodo(AgrupacionReporte agrupacion) {
        return "cast(function('to_char', function('timezone', '" + ZonaHoraria.ECUADOR_REGION + "', c.fechaEmision), '"
            + agrupacion.formato() + "') as String)";
    }

    private static String sumarTipo(TipoComprobante tipo) {
        return "coalesce(sum(case when c.tipoComprobante = '" + tipo.name() + "' then c.importeTotal end), " + DECIMAL_CERO
            + ")";
    }

    private static FiltroReporte conTipoPorDefecto(FiltroReporte filtro, TipoComprobante tipo) {
        return filtro.tipo() != null ? filtro : new FiltroReporte(filtro.empresaRuc(), filtro.desde(), filtro.hasta(),
            filtro.establecimiento(), filtro.puntoEmision(), tipo);
    }

    /** {@code where} común: empresa, rango de emisión, alcance y, si se pide, tipo y estados. */
    private static String armarCondiciones(FiltroReporte filtro, List<EstadoComprobante> estados, Map<String, Object> parametros) {
        StringBuilder donde = new StringBuilder(DONDE_BASE);
        parametros.put(PARAMETRO_RUC, filtro.empresaRuc());
        parametros.put(PARAMETRO_DESDE, filtro.desde());
        parametros.put(PARAMETRO_HASTA, filtro.hasta());
        if (filtro.establecimiento() != null) {
            donde.append(DONDE_ALCANCE_ESTABLECIMIENTO);
            parametros.put(PARAMETRO_ESTABLECIMIENTO, filtro.establecimiento());
        }
        if (filtro.puntoEmision() != null) {
            donde.append(DONDE_ALCANCE_PUNTO);
            parametros.put(PARAMETRO_PUNTO, filtro.puntoEmision());
        }
        if (filtro.tipo() != null) {
            donde.append(DONDE_TIPO);
            parametros.put(PARAMETRO_TIPO, filtro.tipo().name());
        }
        if (estados != null) {
            donde.append(DONDE_ESTADOS);
            parametros.put(PARAMETRO_ESTADOS, estados.stream().map(Enum::name).toList());
        }
        return donde.toString();
    }
}
