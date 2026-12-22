package com.facturacion.identidad.domain.repository;

import java.util.UUID;

import io.smallrye.mutiny.Uni;

/** Quién administra la plataforma: una cuenta es super administrador si tiene fila en {@code usuario_super_admin}. */
public interface SuperAdminRepository {

    Uni<Boolean> existePorUsuario(UUID usuarioId);
}
