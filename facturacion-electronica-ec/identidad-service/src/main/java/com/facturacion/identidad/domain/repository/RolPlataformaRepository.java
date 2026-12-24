package com.facturacion.identidad.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

/** Roles de plataforma (sin empresa) de una cuenta: las filas de {@code usuario_rol_plataforma}. */
public interface RolPlataformaRepository {

    /** Códigos de los roles de plataforma del usuario; vacío si no tiene ninguno. */
    Uni<List<String>> listarRoles(UUID usuarioId);
}
