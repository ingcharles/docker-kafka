package com.facturacion.inventario.application.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.inventario.application.dto.ExistenciaItemResponse;
import com.facturacion.inventario.application.mapper.ExistenciaItemResponseMapper;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.shared.error.CodigoError;

/** Cuánto tiene un ítem en cada bodega de su empresa (la principal primero, luego por código). */
@ApplicationScoped
public class ExistenciaItemService {

    private final ItemRepository itemRepository;
    private final ExistenciaBodegaRepository existenciaRepository;
    private final BodegaRepository bodegaRepository;
    private final ExistenciaItemResponseMapper mapper;

    @Inject
    public ExistenciaItemService(ItemRepository itemRepository, ExistenciaBodegaRepository existenciaRepository,
            BodegaRepository bodegaRepository, ExistenciaItemResponseMapper mapper) {
        this.itemRepository = itemRepository;
        this.existenciaRepository = existenciaRepository;
        this.bodegaRepository = bodegaRepository;
        this.mapper = mapper;
    }

    @WithSession
    public Uni<List<ExistenciaItemResponse>> listarPorItem(UUID itemId) {
        return itemRepository.findById(itemId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.ITEM_NO_ENCONTRADO, itemId))
            .chain(item -> bodegaRepository.findByRuc(item.getRuc())
                .chain(bodegas -> existenciaRepository.findByItemId(itemId).map(existencias -> {
                    Map<UUID, Bodega> porId = bodegas.stream().collect(Collectors.toMap(Bodega::getId, Function.identity()));
                    return existencias.stream()
                        .filter(existencia -> porId.containsKey(existencia.getBodegaId()))
                        .map(existencia -> mapper.toResponse(existencia, porId.get(existencia.getBodegaId())))
                        .sorted(Comparator.comparing(ExistenciaItemResponse::isBodegaPrincipal).reversed()
                            .thenComparing(ExistenciaItemResponse::getBodegaCodigo))
                        .collect(Collectors.toList());
                })));
    }
}
