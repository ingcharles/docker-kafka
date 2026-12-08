package com.facturacion.identidad.infrastructure.persistence.repository;

import java.time.Instant;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Sort;
import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.model.entity.RecuperacionPassword;
import com.facturacion.identidad.domain.repository.RecuperacionPasswordRepository;
import com.facturacion.identidad.infrastructure.persistence.entity.RecuperacionPasswordEntity;

@ApplicationScoped
public class RecuperacionPasswordRepositoryImpl implements RecuperacionPasswordRepository {

    private final RecuperacionPasswordPanacheRepository repository;

    @Inject
    public RecuperacionPasswordRepositoryImpl(RecuperacionPasswordPanacheRepository repository) {
        this.repository = repository;
    }

    @Override
    public Uni<RecuperacionPassword> persist(RecuperacionPassword recuperacion) {
        RecuperacionPasswordEntity entity = new RecuperacionPasswordEntity();
        entity.id = recuperacion.getId();
        entity.usuarioId = recuperacion.getUsuarioId();
        entity.tokenHash = recuperacion.getTokenHash();
        entity.creadoEn = recuperacion.getCreadoEn();
        entity.expiraEn = recuperacion.getExpiraEn();
        entity.usadoEn = recuperacion.getUsadoEn();
        return repository.persist(entity).map(RecuperacionPasswordRepositoryImpl::convertirADominio);
    }

    @Override
    public Uni<RecuperacionPassword> findByTokenHash(String tokenHash) {
        return repository.find("tokenHash", tokenHash).<RecuperacionPasswordEntity>firstResult()
            .map(entity -> entity == null ? null : convertirADominio(entity));
    }

    @Override
    public Uni<Instant> findUltimaCreacion(UUID usuarioId) {
        return repository.find("usuarioId", Sort.descending("creadoEn"), usuarioId)
            .<RecuperacionPasswordEntity>firstResult()
            .map(entity -> entity == null ? null : entity.creadoEn);
    }

    @Override
    public Uni<Integer> marcarUsada(UUID id, Instant ahora) {
        return repository.update("usadoEn = ?1 where id = ?2 and usadoEn is null and expiraEn > ?1", ahora, id);
    }

    @Override
    public Uni<Integer> invalidarVigentes(UUID usuarioId, Instant ahora) {
        return repository.update("usadoEn = ?1 where usuarioId = ?2 and usadoEn is null", ahora, usuarioId);
    }

    private static RecuperacionPassword convertirADominio(RecuperacionPasswordEntity entity) {
        return new RecuperacionPassword(entity.id, entity.usuarioId, entity.tokenHash, entity.creadoEn, entity.expiraEn,
            entity.usadoEn);
    }
}
