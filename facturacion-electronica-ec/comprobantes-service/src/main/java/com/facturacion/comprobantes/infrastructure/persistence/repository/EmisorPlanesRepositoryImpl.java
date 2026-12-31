package com.facturacion.comprobantes.infrastructure.persistence.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EmisorPlanesEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.SuscripcionMapper;

@ApplicationScoped
public class EmisorPlanesRepositoryImpl implements EmisorPlanesRepository {

    private final EmisorPlanesPanacheRepository repository;
    private final SuscripcionMapper mapper;

    @Inject
    public EmisorPlanesRepositoryImpl(EmisorPlanesPanacheRepository repository, SuscripcionMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<EmisorPlanes> find() {
        return repository.findAll().<EmisorPlanesEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<EmisorPlanes> guardar(EmisorPlanes emisor) {
        return repository.findAll().<EmisorPlanesEntity>firstResult().chain(existente -> {
            EmisorPlanesEntity entity = existente == null ? new EmisorPlanesEntity() : existente;
            mapper.copiar(emisor, entity);
            if (existente != null) {
                return Uni.createFrom().item(entity);
            }
            entity.id = UuidV7.generar();
            return repository.persist(entity);
        }).map(mapper::toDomain);
    }
}
