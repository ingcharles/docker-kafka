package com.facturacion.identidad.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.entity.ApiKey;

public interface ApiKeyRepository {

    Uni<ApiKey> persist(ApiKey apiKey);

    Uni<ApiKey> findById(UUID id);

    Uni<List<ApiKey>> findByUsuarioId(UUID usuarioId);

    /** Una página de las api-keys del usuario; los filtros nulos no se aplican y el orden y el corte los hace la base. */
    Uni<ResultadoPagina<ApiKey>> findPaged(int page, int limit, UUID usuarioId, String texto, String ruc, Boolean revocada,
            List<Orden> orden);

    Uni<Boolean> existsByUsuarioIdAndNombre(UUID usuarioId, String nombre);

    /** UPDATE atómico: marca revocada=true solo si pertenece al usuario dueño. Retorna filas afectadas (0 o 1). */
    Uni<Integer> revocar(UUID id, UUID usuarioId);

    /** Api-keys del usuario para ese ruc que siguen vigentes (no revocadas y sin vencer). */
    Uni<List<ApiKey>> findVigentesByUsuarioIdAndRuc(UUID usuarioId, String ruc);
}
