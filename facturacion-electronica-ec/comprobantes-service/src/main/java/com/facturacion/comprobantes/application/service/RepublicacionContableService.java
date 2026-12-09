package com.facturacion.comprobantes.application.service;

import java.time.Instant;
import java.util.List;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.RepublicarContableCommand;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.port.EventosSalientes;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Atiende {@code REPUBLICAR_CONTABLE}: vuelve a armar, desde esta base (la fuente de verdad), los eventos fiscales de los
 * comprobantes que contabilidad pide —mensajes que ya no están en Kafka, o la carga histórica de una empresa que emitió
 * antes de existir contabilidad— y los deja en el outbox con {@code eventId} nuevo. Lo autorizado sale como
 * {@code ComprobanteContabilizable} y lo anulado como {@code ComprobanteAnulado} (que ya lleva la foto completa). Contabilidad
 * no duplica: su clave de negocio es {@code (empresa, comprobante, evento)}.
 */
@ApplicationScoped
public class RepublicacionContableService {

    private static final Logger LOG = Logger.getLogger(RepublicacionContableService.class);

    private static final String MOTIVO_TIPO_DESCONOCIDO = "tipo de comando desconocido";
    private static final String MOTIVO_SIN_EMPRESA = "falta la empresa";
    private static final String MOTIVO_SIN_CRITERIO = "falta el rango de fechas (desde y hasta) o los ids";
    private static final String MOTIVO_RANGO_INVERTIDO = "desde es posterior a hasta";
    private static final String MOTIVO_DEMASIADOS = "pide más comprobantes de los permitidos por comando; parte el rango";

    private final ComprobanteRepository comprobanteRepository;
    private final EventosSalientes salientes;
    private final EventosContables eventos;
    private final int maximoPorComando;

    @Inject
    public RepublicacionContableService(ComprobanteRepository comprobanteRepository, EventosSalientes salientes,
            EventosContables eventos,
            @ConfigProperty(name = "comprobantes.contable.republicacion.maximo") int maximoPorComando) {
        this.comprobanteRepository = comprobanteRepository;
        this.salientes = salientes;
        this.eventos = eventos;
        this.maximoPorComando = maximoPorComando;
    }

    /** Debe correr dentro de una transacción: lee los comprobantes y deja los eventos en el outbox con la misma sesión. */
    public Uni<ResultadoRepublicacion> republicar(RepublicarContableCommand comando) {
        String rechazo = obtenerMotivoDeRechazo(comando);
        if (rechazo != null) {
            return rechazar(comando, rechazo);
        }
        boolean porIds = comando.comprobanteIds() != null && !comando.comprobanteIds().isEmpty();
        Instant desde = porIds ? null : FechasSri.obtenerInicioDelDia(comando.desde());
        Instant hasta = porIds ? null : FechasSri.obtenerInicioDelDia(comando.hasta().plusDays(1));
        return comprobanteRepository.buscarParaRepublicar(comando.empresaRuc(), comando.comprobanteIds(), desde, hasta,
                maximoPorComando + 1)
            .chain(comprobantes -> {
                if (comprobantes.size() > maximoPorComando) {
                    return rechazar(comando, MOTIVO_DEMASIADOS);
                }
                if (comprobantes.isEmpty()) {
                    LogCodificado.info(LOG, CodigoLog.REPUBLICACION_CONTABLE_APLICADA, null, comando.eventId(), 0);
                    return Uni.createFrom().item(ResultadoRepublicacion.SIN_COMPROBANTES);
                }
                return registrar(comprobantes)
                    .invoke(() -> LogCodificado.info(LOG, CodigoLog.REPUBLICACION_CONTABLE_APLICADA, null,
                        comando.eventId(), comprobantes.size()))
                    .replaceWith(ResultadoRepublicacion.PUBLICADA);
            });
    }

    /** {@code null} si el comando se puede atender; si no, por qué no. */
    String obtenerMotivoDeRechazo(RepublicarContableCommand comando) {
        if (!ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE.equals(comando.tipoComando())) {
            return MOTIVO_TIPO_DESCONOCIDO;
        }
        if (comando.empresaRuc() == null || comando.empresaRuc().isBlank()) {
            return MOTIVO_SIN_EMPRESA;
        }
        boolean porIds = comando.comprobanteIds() != null && !comando.comprobanteIds().isEmpty();
        if (!porIds && (comando.desde() == null || comando.hasta() == null)) {
            return MOTIVO_SIN_CRITERIO;
        }
        if (!porIds && comando.desde().isAfter(comando.hasta())) {
            return MOTIVO_RANGO_INVERTIDO;
        }
        return null;
    }

    private Uni<ResultadoRepublicacion> rechazar(RepublicarContableCommand comando, String motivo) {
        LogCodificado.warn(LOG, CodigoLog.REPUBLICACION_CONTABLE_RECHAZADA, null, comando.eventId(), motivo);
        return Uni.createFrom().item(ResultadoRepublicacion.RECHAZADA);
    }

    private Uni<Void> registrar(List<Comprobante> comprobantes) {
        return Multi.createFrom().iterable(comprobantes)
            .onItem().transformToUniAndConcatenate(comprobante -> salientes.registrar(armarEvento(comprobante)))
            .collect().asList()
            .replaceWithVoid();
    }

    private EventoSaliente armarEvento(Comprobante comprobante) {
        return EstadoComprobante.ANULADO.equals(comprobante.getEstado())
            ? eventos.construirEventoAnulado(comprobante)
            : eventos.construirEventoContabilizable(comprobante);
    }
}
