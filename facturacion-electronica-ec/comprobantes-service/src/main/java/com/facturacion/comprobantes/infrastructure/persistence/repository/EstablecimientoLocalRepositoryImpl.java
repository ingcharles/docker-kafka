package com.facturacion.comprobantes.infrastructure.persistence.repository;


import java.util.List;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.comprobantes.domain.model.entity.EstablecimientoLocal;
import com.facturacion.comprobantes.domain.repository.EstablecimientoLocalRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstablecimientoLocalEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.EstablecimientoLocalMapper;

@ApplicationScoped
public class EstablecimientoLocalRepositoryImpl implements EstablecimientoLocalRepository {

    private final EstablecimientoLocalPanacheRepository repository;
    private final EstablecimientoLocalMapper mapper;

    @Inject
    public EstablecimientoLocalRepositoryImpl(EstablecimientoLocalPanacheRepository repository,
            EstablecimientoLocalMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<EstablecimientoLocal> insertarOActualizar(EstablecimientoLocal domain) {
        return repository.<EstablecimientoLocalEntity>find("ruc = ?1 and codigo = ?2", domain.getRuc(),
                domain.getCodigo())
            .firstResult()
            .onItem().transformToUni(existente -> {
                if (existente == null) {
                    EstablecimientoLocalEntity nueva = mapper.toEntity(domain);
                    nueva.id = UuidV7.generar();
                    return repository.persist(nueva).map(mapper::toDomain);
                }
                existente.activo = domain.isActivo();
                existente.actualizadoEn = domain.getActualizadoEn();
                return Uni.createFrom().item(mapper.toDomain(existente));
            });
    }

    @Override
    public Uni<EstablecimientoLocal> findByRucAndCodigo(String ruc, String codigo) {
        return repository.<EstablecimientoLocalEntity>find("ruc = ?1 and codigo = ?2", ruc, codigo).firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<List<EstablecimientoLocal>> findActivosByRuc(String ruc) {
        return repository.<EstablecimientoLocalEntity>list("ruc = ?1 and activo = ?2 order by codigo", ruc, true)
            .map(entidades -> entidades.stream().map(mapper::toDomain).toList());
    }
}
