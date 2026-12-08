package com.facturacion.identidad.domain.repository;

import java.time.Instant;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.model.entity.RecuperacionPassword;

public interface RecuperacionPasswordRepository {

    Uni<RecuperacionPassword> persist(RecuperacionPassword recuperacion);

    /** La solicitud con ese hash de token, o {@code null}. */
    Uni<RecuperacionPassword> findByTokenHash(String tokenHash);

    /** Cuándo se creó la última solicitud del usuario, o {@code null} si nunca pidió una. */
    Uni<Instant> findUltimaCreacion(UUID usuarioId);

    /**
     * Marca como usada una solicitud vigente. Devuelve cuántas filas cambió: 0 si otra petición ya la usó (el uso es
     * único aunque lleguen dos a la vez).
     */
    Uni<Integer> marcarUsada(UUID id, Instant ahora);

    /** Invalida las solicitudes vigentes del usuario (al pedir otra o al cambiar la contraseña). */
    Uni<Integer> invalidarVigentes(UUID usuarioId, Instant ahora);
}
