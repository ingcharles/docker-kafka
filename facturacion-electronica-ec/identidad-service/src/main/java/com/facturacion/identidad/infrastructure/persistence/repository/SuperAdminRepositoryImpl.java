package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.repository.SuperAdminRepository;

@ApplicationScoped
public class SuperAdminRepositoryImpl implements SuperAdminRepository {

    private final SuperAdminPanacheRepository panache;

    @Inject
    public SuperAdminRepositoryImpl(SuperAdminPanacheRepository panache) {
        this.panache = panache;
    }

    @Override
    public Uni<Boolean> existePorUsuario(UUID usuarioId) {
        return panache.findById(usuarioId).map(otorgado -> otorgado != null);
    }
}
