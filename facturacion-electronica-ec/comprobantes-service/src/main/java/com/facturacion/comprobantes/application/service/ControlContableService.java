package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Instant;
import java.time.Instant;
import java.time.LocalDate;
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

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.ImpuestoControl;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.Totales;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoDeControl;
import com.facturacion.comprobantes.domain.model.vo.TotalControl;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.port.EventosSalientes;
import com.facturacion.comprobantes.domain.repository.ReporteRepository;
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

    private final ReporteRepository reportes;
    private final EventosSalientes salientes;
    private final EventosContables eventos;

    @Inject
    public ControlContableService(ReporteRepository reportes, EventosSalientes salientes, EventosContables eventos) {
        this.reportes = reportes;
        this.salientes = salientes;
        this.eventos = eventos;
    }

    /** Publica los totales de control de {@code fecha} (día de Ecuador); devuelve cuántos eventos dejó en el outbox. */
    public Uni<Integer> publicarControl(LocalDate fecha) {
        Instant desde = FechasSri.obtenerInicioDelDia(fecha);
        Instant hasta = FechasSri.obtenerInicioDelDia(fecha.plusDays(1));
        // Una sesión no admite dos consultas a la vez: primero los totales y luego los impuestos.
        return Panache.withSession(() -> reportes.sumarTotalesDeControl(desde, hasta)
                .chain(totales -> reportes.sumarImpuestosDeControl(desde, hasta)
                    .map(impuestos -> armarEventos(fecha, totales, impuestos))))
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
    Map<String, List<EventoSaliente>> armarEventos(LocalDate fecha, List<TotalControl> totales, List<ImpuestoDeControl> impuestos) {
        Map<String, List<EventoSaliente>> porEmpresa = new LinkedHashMap<>();
        Map<List<String>, Boolean> vistos = new LinkedHashMap<>();
        for (TotalControl fila : totales) {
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

    private static Totales armarTotales(List<String> grupo, boolean anulado, List<TotalControl> totales,
            List<ImpuestoDeControl> impuestos) {
        TotalControl suma = totales.stream()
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
}
