package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.pgclient.PgPool;
import io.vertx.mutiny.sqlclient.Row;
import io.vertx.mutiny.sqlclient.RowSet;
import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.ImpuestoControl;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.Totales;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.port.EventosSalientes;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Totales de control contable de un día: por empresa y por {@code (fecha de emisión, tipo, ambiente)}, cuántos comprobantes
 * contó este servicio como emitidos (AUTORIZADO y NOTIFICADO), su subtotal, su total y el resumen de impuestos, y aparte lo
 * anulado. Contabilidad los compara con su propio agregado; si difieren, pide {@code REPUBLICAR_CONTABLE}. Es el mismo
 * cálculo del reporte de impuestos, pero por tipo y sin signo (la nota de crédito se compara como lo que es). La guía de
 * remisión no entra. Se agrega con SQL (nada se carga en memoria por comprobante) y cada empresa publica en su propia
 * transacción corta: una empresa que falla no frena a las demás.
 */
@ApplicationScoped
public class ControlContableService {

    private static final Logger LOG = Logger.getLogger(ControlContableService.class);

    private static final List<String> ESTADOS_CONTROLADOS = List.of(EstadoComprobante.AUTORIZADO.name(),
        EstadoComprobante.NOTIFICADO.name(), EstadoComprobante.ANULADO.name());

    private static final String DONDE_DEL_DIA = " where c.fecha_emision >= $1::timestamptz and c.fecha_emision < $2::timestamptz"
        + " and c.estado in " + ReporteService.armarLista(ESTADOS_CONTROLADOS) + " and c.tipo_comprobante <> '"
        + TipoComprobante.GUIA_REMISION.name() + "'";

    static final String SQL_TOTALES = "select c.empresa_ruc as empresa, c.tipo_comprobante as tipo, c.ambiente as ambiente, "
        + "(c.estado = '" + EstadoComprobante.ANULADO.name() + "') as anulado, count(*) as cantidad, "
        + "coalesce(sum(c.subtotal_sin_impuestos), 0)::text as subtotal, coalesce(sum(c.importe_total), 0)::text as total "
        + "from comprobante c" + DONDE_DEL_DIA + " group by 1, 2, 3, 4 order by 1, 2, 3, 4";

    /** Para una retención el «código de porcentaje» del resumen es su código de retención. */
    static final String SQL_IMPUESTOS = "select c.empresa_ruc as empresa, c.tipo_comprobante as tipo, c.ambiente as ambiente, "
        + "(c.estado = '" + EstadoComprobante.ANULADO.name() + "') as anulado, di.codigo as codigo, "
        + "coalesce(di.codigo_retencion, di.codigo_porcentaje) as codigo_porcentaje, "
        + "coalesce(sum(di.base_imponible), 0)::text as base, coalesce(sum(di.valor), 0)::text as valor "
        + "from detalle_impuesto di join detalle_comprobante d on d.id = di.detalle_id "
        + "join comprobante c on c.id = d.comprobante_id" + DONDE_DEL_DIA + " group by 1, 2, 3, 4, 5, 6 order by 1, 2, 3, 4, 5, 6";

    private final PgPool pool;
    private final EventosSalientes salientes;
    private final EventosContables eventos;

    @Inject
    public ControlContableService(PgPool pool, EventosSalientes salientes, EventosContables eventos) {
        this.pool = pool;
        this.salientes = salientes;
        this.eventos = eventos;
    }

    /** Publica los totales de control de {@code fecha} (día de Ecuador); devuelve cuántos eventos dejó en el outbox. */
    public Uni<Integer> publicarControl(LocalDate fecha) {
        Tuple parametros = Tuple.tuple()
            .addOffsetDateTime(FechasSri.obtenerInicioDelDia(fecha).atOffset(ZoneOffset.UTC))
            .addOffsetDateTime(FechasSri.obtenerInicioDelDia(fecha.plusDays(1)).atOffset(ZoneOffset.UTC));
        return Uni.combine().all().unis(pool.preparedQuery(SQL_TOTALES).execute(parametros),
                pool.preparedQuery(SQL_IMPUESTOS).execute(parametros))
            .asTuple()
            .map(filas -> armarEventos(fecha, leerTotales(filas.getItem1()), leerImpuestos(filas.getItem2())))
            .chain(porEmpresa -> publicarPorEmpresa(fecha, porEmpresa));
    }

    private Uni<Integer> publicarPorEmpresa(LocalDate fecha, Map<String, List<EventoSaliente>> porEmpresa) {
        return Multi.createFrom().iterable(porEmpresa.values())
            .onItem().transformToUniAndConcatenate(lote -> Panache.withTransaction(() -> registrarLote(lote))
                .onFailure().recoverWithItem(falla -> {
                    LogCodificado.error(LOG, falla, CodigoLog.CONTROL_CONTABLE_FALLIDO, null, fecha);
                    return 0;
                }))
            .collect().in(() -> new int[1], (suma, publicados) -> suma[0] += publicados)
            .map(suma -> suma[0])
            .invoke(total -> LogCodificado.info(LOG, CodigoLog.CONTROL_CONTABLE_PUBLICADO, null, fecha, total));
    }

    private Uni<Integer> registrarLote(List<EventoSaliente> lote) {
        return Multi.createFrom().iterable(lote)
            .onItem().transformToUniAndConcatenate(salientes::registrar)
            .collect().asList()
            .map(List::size);
    }

    /** Un evento por {@code (empresa, tipo, ambiente)}, agrupados por empresa (cada grupo va en su transacción). */
    Map<String, List<EventoSaliente>> armarEventos(LocalDate fecha, List<FilaTotales> totales, List<FilaImpuesto> impuestos) {
        Map<String, List<EventoSaliente>> porEmpresa = new LinkedHashMap<>();
        Map<List<String>, Boolean> vistos = new LinkedHashMap<>();
        for (FilaTotales fila : totales) {
            List<String> grupo = List.of(fila.empresa(), fila.tipo(), fila.ambiente());
            if (vistos.putIfAbsent(grupo, Boolean.TRUE) != null) {
                continue;
            }
            Totales emitidos = armarTotales(grupo, false, totales, impuestos);
            Totales anulados = armarTotales(grupo, true, totales, impuestos);
            porEmpresa.computeIfAbsent(fila.empresa(), empresa -> new ArrayList<>())
                .add(eventos.construirEventoControl(fila.empresa(), fecha, fila.tipo(), fila.ambiente(), emitidos, anulados));
        }
        return porEmpresa;
    }

    private static Totales armarTotales(List<String> grupo, boolean anulado, List<FilaTotales> totales,
            List<FilaImpuesto> impuestos) {
        FilaTotales suma = totales.stream()
            .filter(fila -> fila.anulado() == anulado && perteneceAlGrupo(grupo, fila.empresa(), fila.tipo(), fila.ambiente()))
            .findFirst().orElse(null);
        List<ImpuestoControl> resumen = impuestos.stream()
            .filter(fila -> fila.anulado() == anulado && perteneceAlGrupo(grupo, fila.empresa(), fila.tipo(), fila.ambiente()))
            .map(fila -> new ImpuestoControl(fila.codigo(), fila.codigoPorcentaje(), fila.base(), fila.valor())).toList();
        if (suma == null) {
            return new Totales(0, BigDecimal.ZERO, BigDecimal.ZERO, List.of());
        }
        return new Totales(suma.cantidad(), suma.subtotal(), suma.total(), resumen);
    }

    private static boolean perteneceAlGrupo(List<String> grupo, String empresa, String tipo, String ambiente) {
        return Objects.equals(grupo, List.of(empresa, tipo, ambiente));
    }

    private static List<FilaTotales> leerTotales(RowSet<Row> filas) {
        List<FilaTotales> lista = new ArrayList<>();
        filas.forEach(fila -> lista.add(new FilaTotales(fila.getString("empresa"), fila.getString("tipo"),
            fila.getString("ambiente"), fila.getBoolean("anulado"), fila.getLong("cantidad"),
            ReporteService.obtenerDecimal(fila, "subtotal"), ReporteService.obtenerDecimal(fila, "total"))));
        return lista;
    }

    private static List<FilaImpuesto> leerImpuestos(RowSet<Row> filas) {
        List<FilaImpuesto> lista = new ArrayList<>();
        filas.forEach(fila -> lista.add(new FilaImpuesto(fila.getString("empresa"), fila.getString("tipo"),
            fila.getString("ambiente"), fila.getBoolean("anulado"), fila.getString("codigo"),
            fila.getString("codigo_porcentaje"), ReporteService.obtenerDecimal(fila, "base"),
            ReporteService.obtenerDecimal(fila, "valor"))));
        return lista;
    }

    /** Una fila de la consulta de totales: un grupo {@code (empresa, tipo, ambiente)} emitido o anulado. */
    record FilaTotales(String empresa, String tipo, String ambiente, boolean anulado, long cantidad, BigDecimal subtotal,
            BigDecimal total) {
    }

    /** Una fila de la consulta de impuestos del mismo grupo. */
    record FilaImpuesto(String empresa, String tipo, String ambiente, boolean anulado, String codigo,
            String codigoPorcentaje, BigDecimal base, BigDecimal valor) {
    }
}
