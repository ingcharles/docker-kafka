package com.facturacion.comprobantes.application.service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.application.dto.ComprobanteResponse;
import com.facturacion.comprobantes.application.mapper.ComprobanteResponseMapper;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroComprobantes;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Lado de consulta de los comprobantes (separado de la emisión, que es otra responsabilidad). Todas las consultas
 * son de una empresa: un comprobante de otro RUC se trata como inexistente (404), así que una api-key no ve ni
 * revela los de las demás.
 */
@ApplicationScoped
public class ComprobanteConsultaService {

    private final ComprobanteRepository comprobanteRepository;
    private final ComprobanteResponseMapper mapper;

    @Inject
    public ComprobanteConsultaService(ComprobanteRepository comprobanteRepository, ComprobanteResponseMapper mapper) {
        this.comprobanteRepository = comprobanteRepository;
        this.mapper = mapper;
    }

    @WithSession
    public Uni<ComprobanteResponse> obtenerPorId(UUID id, String empresaRuc) {
        return obtenerDominioPorId(id, empresaRuc).map(mapper::toResponse);
    }

    @WithSession
    public Uni<Comprobante> obtenerDominioPorId(UUID id, String empresaRuc) {
        return comprobanteRepository.findById(id)
            .onItem().transform(comprobante -> filtrarPorEmpresa(comprobante, empresaRuc))
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.COMPROBANTE_NO_ENCONTRADO, id));
    }

    /** El filtro lleva siempre el RUC de la api-key: el listado nunca cruza empresas. */
    @WithSession
    public Uni<PaginadoResponse<ComprobanteResponse>> listarPaginado(int page, int limit, FiltroComprobantes filtro,
            List<Orden> orden) {
        return comprobanteRepository.findPaged(page, limit, filtro, orden)
            .map((ResultadoPagina<Comprobante> resultadoPagina) -> {
                List<ComprobanteResponse> items = resultadoPagina.items().stream()
                    .map(mapper::toResponse)
                    .collect(Collectors.toList());
                return PaginadoResponse.of(items, page, limit, resultadoPagina.total());
            });
    }

    private static Comprobante filtrarPorEmpresa(Comprobante comprobante, String empresaRuc) {
        return comprobante != null && comprobante.getEmpresaRuc().equals(empresaRuc) ? comprobante : null;
    }
}
