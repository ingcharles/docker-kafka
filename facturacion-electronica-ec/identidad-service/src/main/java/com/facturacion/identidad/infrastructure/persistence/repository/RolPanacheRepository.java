package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;

import io.quarkus.hibernate.reactive.panache.PanacheRepositoryBase;

import com.facturacion.identidad.infrastructure.persistence.entity.RolEntity;

@ApplicationScoped
public class RolPanacheRepository implements PanacheRepositoryBase<RolEntity, UUID> {
}
