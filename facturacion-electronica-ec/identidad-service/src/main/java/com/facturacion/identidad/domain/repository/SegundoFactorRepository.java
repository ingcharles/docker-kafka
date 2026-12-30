package com.facturacion.identidad.domain.repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.model.entity.SegundoFactor;

public interface SegundoFactorRepository {

    Uni<SegundoFactor> findByUsuarioId(UUID usuarioId);

    /** El que tiene ese desafío sin vencer, o {@code null}. */
    Uni<SegundoFactor> findByDesafio(String huella, Instant ahora);

    /** Inserta el de la cuenta o actualiza el que ya tiene. */
    Uni<SegundoFactor> guardar(SegundoFactor segundoFactor);

    /** Cierra el desafío y deja el factor activo; 1 si el desafío seguía pendiente (dos peticiones a la vez: solo gana una). */
    Uni<Integer> cerrarDesafio(UUID id, String huella, Long ultimoPaso, Instant ahora);

    Uni<Void> reemplazarCodigos(UUID usuarioId, List<String> huellas, Instant ahora);

    /** 1 si la huella era un código sin usar de la cuenta, que queda usado. */
    Uni<Integer> consumirCodigo(UUID usuarioId, String huella, Instant ahora);

    /** Si alguno de los roles de la cuenta (en sus empresas o de plataforma) exige segundo factor. */
    Uni<Boolean> exigidoPorSusRoles(UUID usuarioId);
}
