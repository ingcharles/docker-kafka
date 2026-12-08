package com.facturacion.inventario.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.ImagenItem;

public interface ImagenItemRepository {

    Uni<ImagenItem> persist(ImagenItem imagen);

    Uni<ImagenItem> findById(UUID id);

    /** Una página de las imágenes del ítem, ordenada y cortada por la base. */
    Uni<ResultadoPagina<ImagenItem>> findPagedByItemId(int page, int limit, UUID itemId, List<Orden> orden);

    /** Antes de marcar una imagen como principal, desmarca cualquier otra del mismo ítem. */
    Uni<Integer> desmarcarPrincipal(UUID itemId);

    Uni<Boolean> deleteById(UUID id);
}
