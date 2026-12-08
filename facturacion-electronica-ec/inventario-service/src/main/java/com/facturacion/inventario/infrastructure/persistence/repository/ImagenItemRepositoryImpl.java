package com.facturacion.inventario.infrastructure.persistence.repository;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Page;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.ImagenItem;
import com.facturacion.inventario.domain.repository.ImagenItemRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.ImagenItemEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.ImagenItemMapper;

@ApplicationScoped
public class ImagenItemRepositoryImpl implements ImagenItemRepository {

    private static final String CAMPO_ITEM = "itemId";

    private final ImagenItemPanacheRepository repository;
    private final ImagenItemMapper mapper;

    @Inject
    public ImagenItemRepositoryImpl(ImagenItemPanacheRepository repository, ImagenItemMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<ImagenItem> persist(ImagenItem domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<ImagenItem> findById(UUID id) {
        return repository.<ImagenItemEntity>findById(id)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<ImagenItem>> findPagedByItemId(int page, int limit, UUID itemId, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql().igual(CAMPO_ITEM, itemId);
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<ImagenItemEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();
        return Uni.combine().all().unis(itemsUni, countUni).asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()), tuple.getItem2()));
    }

    @Override
    public Uni<Integer> desmarcarPrincipal(UUID itemId) {
        return repository.update("esPrincipal = false where itemId = ?1 and esPrincipal = true", itemId);
    }

    @Override
    public Uni<Boolean> deleteById(UUID id) {
        return repository.deleteById(id);
    }
}
