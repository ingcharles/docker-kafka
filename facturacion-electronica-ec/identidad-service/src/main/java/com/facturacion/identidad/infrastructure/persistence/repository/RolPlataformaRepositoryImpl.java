package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.repository.RolPlataformaRepository;

@ApplicationScoped
public class RolPlataformaRepositoryImpl implements RolPlataformaRepository {

    private final RolPlataformaPanacheRepository panache;

    @Inject
    public RolPlataformaRepositoryImpl(RolPlataformaPanacheRepository panache) {
        this.panache = panache;
    }

    @Override
    public Uni<List<String>> listarRoles(UUID usuarioId) {
        return panache.list("usuarioId", usuarioId).map(filas -> filas.stream().map(fila -> fila.rol).sorted().toList());
    }
}
