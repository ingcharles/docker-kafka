package com.facturacion.comprobantes.application.service;

import java.util.Arrays;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.FormatoTicket;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;
import com.facturacion.comprobantes.domain.port.AnchosTicket;
import com.facturacion.comprobantes.domain.port.GeneradorTicket;
import com.facturacion.comprobantes.domain.repository.ConfiguracionEmpresaLocalRepository;
import com.facturacion.comprobantes.domain.repository.CatalogoSriRepository;
import com.facturacion.comprobantes.domain.service.SeleccionAnchoTicket;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Arma el ticket (recibo corto para impresora térmica) de un comprobante ya emitido. Solo lee: el ticket sale de los
 * datos del comprobante y de los catálogos a su fecha de emisión; se puede pedir las veces que haga falta.
 */
@ApplicationScoped
public class TicketService {

    private final ComprobanteConsultaService consultaService;
    private final CatalogoSriRepository catalogoSriRepository;
    private final GeneradorTicket generadorTicket;
    private final AnchosTicket anchosTicket;
    private final ConfiguracionEmpresaLocalRepository configuracionRepository;

    @Inject
    public TicketService(ComprobanteConsultaService consultaService, CatalogoSriRepository catalogoSriRepository,
            GeneradorTicket generadorTicket, AnchosTicket anchosTicket,
            ConfiguracionEmpresaLocalRepository configuracionRepository) {
        this.consultaService = consultaService;
        this.catalogoSriRepository = catalogoSriRepository;
        this.generadorTicket = generadorTicket;
        this.anchosTicket = anchosTicket;
        this.configuracionRepository = configuracionRepository;
    }

    /** El ticket, el formato y el ancho con los que se armó (para las cabeceras de la respuesta). */
    public record Ticket(byte[] contenido, FormatoTicket formato, String claveAcceso, int anchoMilimetros) {
    }

    @WithSession
    public Uni<Ticket> generar(UUID id, String empresaRuc, String formatoSolicitado, Integer anchoMilimetros) {
        FormatoTicket formato = FormatoTicket.buscarPorNombre(formatoSolicitado).orElseThrow(
            () -> new ErrorNegocioException(CodigoError.TICKET_PARAMETRO_INVALIDO, FormatoTicket.PARAMETRO, formatoSolicitado,
                Arrays.stream(FormatoTicket.values()).map(FormatoTicket::nombre).toList()));
        return consultaService.obtenerDominioPorId(id, empresaRuc)
            .onItem().transformToUni(comprobante -> {
                if (!esTipoConTicket(comprobante)) {
                    return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.TICKET_TIPO_NO_DISPONIBLE,
                        comprobante.getTipoComprobante().nombre()));
                }
                return elegirAncho(empresaRuc, anchoMilimetros).chain(ancho ->
                    catalogoSriRepository.cargar(FechasSri.convertirAFecha(comprobante.getFechaEmision()))
                        .map(catalogos -> new Ticket(generadorTicket.generar(comprobante, formato, ancho, catalogos), formato,
                            comprobante.getClaveAcceso(), ancho.milimetros())));
            });
    }

    private Uni<AnchoTicket> elegirAncho(String empresaRuc, Integer pedido) {
        return configuracionRepository.findByRucAndClave(empresaRuc, AnchoTicket.CLAVE_AJUSTE)
            .chain(ajuste -> anchosTicket.listarActivos()
                .map(disponibles -> SeleccionAnchoTicket.elegir(disponibles, pedido, ajuste == null ? null : ajuste.getValor())
                    .orElseThrow(() -> new ErrorNegocioException(CodigoError.TICKET_PARAMETRO_INVALIDO, AnchoTicket.PARAMETRO,
                        pedido, disponibles.stream().map(AnchoTicket::milimetros).toList()))));
    }

    /** Guías de remisión y retenciones no tienen líneas con precio ni totales de venta: no hay qué cobrar en un ticket. */
    private static boolean esTipoConTicket(Comprobante comprobante) {
        TipoComprobante tipo = comprobante.getTipoComprobante();
        return !TipoComprobante.GUIA_REMISION.equals(tipo) && !TipoComprobante.RETENCION.equals(tipo);
    }
}
