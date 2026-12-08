package com.facturacion.orquestacion.application.service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.orquestacion.application.dto.SagaResponse;
import com.facturacion.orquestacion.application.dto.PasoSagaResponse;
import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.entity.PasoSaga;
import com.facturacion.orquestacion.domain.model.vo.FiltroSagas;
import com.facturacion.orquestacion.domain.repository.InstanciaSagaRepository;
import com.facturacion.orquestacion.domain.repository.PasoSagaRepository;
import com.facturacion.orquestacion.shared.error.OrquestacionError;

@ApplicationScoped
public class ConsultaSagaService {

    private final InstanciaSagaRepository instanciaSagaRepository;
    private final PasoSagaRepository pasoSagaRepository;

    @Inject
    public ConsultaSagaService(InstanciaSagaRepository instanciaSagaRepository, PasoSagaRepository pasoSagaRepository) {
        this.instanciaSagaRepository = instanciaSagaRepository;
        this.pasoSagaRepository = pasoSagaRepository;
    }

    /**
     * @param empresaRuc RUC de la api-key: una saga de otra empresa responde igual que una inexistente (404), para no
     *                   revelar que existe.
     */
    @WithSession
    public Uni<SagaResponse> getByComprobanteId(UUID comprobanteId, String empresaRuc) {
        return instanciaSagaRepository.findById(comprobanteId)
            .onItem().transform(saga -> saga != null && saga.getEmpresaRuc().equals(empresaRuc) ? saga : null)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(OrquestacionError.SAGA_NO_ENCONTRADA, comprobanteId))
            .onItem().transformToUni(saga -> pasoSagaRepository.findBySagaId(comprobanteId)
                .map(steps -> toResponse(saga, steps)));
    }

    @WithSession
    public Uni<PaginadoResponse<SagaResponse>> listPaged(int page, int limit, FiltroSagas filtro, List<Orden> orden) {
        return instanciaSagaRepository.findPaged(page, limit, filtro, orden)
            .map((ResultadoPagina<InstanciaSaga> resultadoPagina) -> {
                List<SagaResponse> items = resultadoPagina.items().stream()
                    .map(saga -> toResponse(saga, List.of()))
                    .collect(Collectors.toList());
                return PaginadoResponse.of(items, page, limit, resultadoPagina.total());
            });
    }

    private SagaResponse toResponse(InstanciaSaga saga, List<PasoSaga> steps) {
        SagaResponse response = new SagaResponse();
        response.setComprobanteId(saga.getId());
        response.setState(saga.getState().name());
        response.setEmpresaRuc(saga.getEmpresaRuc());
        response.setClaveAcceso(saga.getClaveAcceso());
        response.setAmbiente(saga.getAmbiente());
        response.setFailureReason(saga.getFailureReason());
        response.setCreatedAt(saga.getCreatedAt());
        response.setUpdatedAt(saga.getUpdatedAt());
        response.setReintentos(saga.getReintentos());
        response.setReintentosNotificacion(saga.getReintentosNotificacion());
        response.setSteps(steps.stream().map(this::toStepResponse).collect(Collectors.toList()));
        return response;
    }

    private PasoSagaResponse toStepResponse(PasoSaga step) {
        PasoSagaResponse response = new PasoSagaResponse();
        response.setStepName(step.getStepName());
        response.setStatus(step.getStatus());
        response.setCreatedAt(step.getCreatedAt());
        return response;
    }
}
