package com.facturacion.comprobantes.application.service;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.AnularComprobanteRequest;
import com.facturacion.comprobantes.application.dto.CondicionAnulacionResponse;
import com.facturacion.comprobantes.application.dto.ComprobanteResponse;
import com.facturacion.comprobantes.application.mapper.ComprobanteResponseMapper;
import com.facturacion.comprobantes.application.mapper.CondicionAnulacionResponseMapper;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.port.EventosSalientes;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.domain.service.AnulacionValidador;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Registra la anulación de un comprobante autorizado. La anulación formal se hace en el portal del SRI: este servicio
 * solo deja constancia (estado {@code ANULADO}, fecha y motivo) para que el comprobante deje de contar en los reportes y
 * en lo ya aplicado por notas de crédito. También pide deshacer el movimiento de
 * inventario que haya hecho el comprobante.
 */
@ApplicationScoped
public class AnulacionComprobanteService {

    private final ComprobanteRepository comprobanteRepository;
    private final ComprobanteResponseMapper mapper;
    private final EventosSalientes salientes;
    private final EventosContables eventosContables;
    private final EventosComprobante eventosComprobante;
    private final ConsultaReglaAnulacion consultaRegla;
    private final CondicionAnulacionResponseMapper condicionMapper;

    @Inject
    public AnulacionComprobanteService(ComprobanteRepository comprobanteRepository, ComprobanteResponseMapper mapper,
            EventosSalientes salientes, EventosContables eventosContables, EventosComprobante eventosComprobante,
            ConsultaReglaAnulacion consultaRegla, CondicionAnulacionResponseMapper condicionMapper) {
        this.comprobanteRepository = comprobanteRepository;
        this.mapper = mapper;
        this.salientes = salientes;
        this.eventosContables = eventosContables;
        this.eventosComprobante = eventosComprobante;
        this.consultaRegla = consultaRegla;
        this.condicionMapper = condicionMapper;
    }

    /** @param empresaRuc el de la api-key: un comprobante de otra empresa se trata como inexistente (404). */
    @WithTransaction
    public Uni<ComprobanteResponse> anular(UUID comprobanteId, String empresaRuc, AnularComprobanteRequest request) {
        LocalDate dia = request.fechaAnulacion() == null ? FechasSri.obtenerHoy() : request.fechaAnulacion();
        if (dia.isAfter(FechasSri.obtenerHoy())) {
            throw new ErrorNegocioException(CodigoError.ANULACION_FECHA_FUTURA, dia);
        }
        return buscarDeLaEmpresa(comprobanteId, empresaRuc)
            .onItem().transformToUni(comprobante -> {
                if (!comprobante.getEstado().puedeAnularse()) {
                    return Uni.createFrom().<Comprobante>failure(
                        new ConflictoException(CodigoError.ANULACION_NO_PERMITIDA, comprobante.getEstado()));
                }
                return consultaRegla.obtener(comprobante.getTipoComprobante()).chain(regla -> {
                    AnulacionValidador.validar(comprobante, regla, dia, Boolean.TRUE.equals(request.aceptadaPorReceptor()));
                    comprobante.marcarAnulado(request.motivo().trim(), FechasSri.obtenerInicioDelDia(dia));
                    return comprobanteRepository.update(comprobante).chain(this::publicarAnulado)
                        .chain(this::pedirReversoDeInventario);
                });
            })
            .map(mapper::toResponse);
    }

    /** Para que la pantalla avise antes de intentar: si se puede, hasta cuándo y si falta la aceptación. */
    @WithSession
    public Uni<CondicionAnulacionResponse> consultarCondicion(UUID comprobanteId, String empresaRuc) {
        return buscarDeLaEmpresa(comprobanteId, empresaRuc)
            .chain(comprobante -> consultaRegla.obtener(comprobante.getTipoComprobante())
                .map(regla -> condicionMapper.toResponse(AnulacionValidador.evaluar(comprobante, regla))));
    }

    private Uni<Comprobante> buscarDeLaEmpresa(UUID comprobanteId, String empresaRuc) {
        return comprobanteRepository.findById(comprobanteId)
            .onItem().transform(comprobante -> comprobante != null && empresaRuc.equals(comprobante.getEmpresaRuc()) ? comprobante : null)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.COMPROBANTE_NO_ENCONTRADO, comprobanteId));
    }

    private Uni<Comprobante> pedirReversoDeInventario(Comprobante comprobante) {
        if (!EventosComprobante.mueveInventario(comprobante)) {
            return Uni.createFrom().item(comprobante);
        }
        return salientes.registrar(eventosComprobante.construirEventoAnuladoParaInventario(comprobante))
            .replaceWith(comprobante);
    }

    /** El evento fiscal de la anulación sale en la misma transacción que el cambio de estado. */
    private Uni<Comprobante> publicarAnulado(Comprobante comprobante) {
        if (!EventosContables.esContable(comprobante)) {
            return Uni.createFrom().item(comprobante);
        }
        return salientes.registrar(eventosContables.construirEventoAnulado(comprobante)).replaceWith(comprobante);
    }
}
