package com.facturacion.comprobantes.infrastructure.persistence.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.vo.Plan;
import com.facturacion.comprobantes.domain.repository.PlanRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PlanEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.SuscripcionMapper;

@ApplicationScoped
public class PlanRepositoryImpl implements PlanRepository {

    private final PlanPanacheRepository repository;
    private final SuscripcionMapper mapper;

    @Inject
    public PlanRepositoryImpl(PlanPanacheRepository repository, SuscripcionMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Plan> findByCodigo(String codigo) {
        return repository.find("codigo", codigo).<PlanEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }
}
