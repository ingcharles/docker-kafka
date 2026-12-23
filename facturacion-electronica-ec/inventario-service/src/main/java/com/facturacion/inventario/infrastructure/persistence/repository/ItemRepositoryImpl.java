package com.facturacion.inventario.infrastructure.persistence.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Page;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.vo.FiltroItems;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.ItemEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.ItemMapper;

@ApplicationScoped
public class ItemRepositoryImpl implements ItemRepository {

    private static final String CONDICION_STOCK_BAJO = "tipo = 'PRODUCTO' and cantidadDisponible <= stockMinimo";
    private static final List<String> CAMPOS_TEXTO = List.of("descripcion", "codigoPrincipal", "codigoAuxiliar");

    private final ItemPanacheRepository repository;
    private final ItemMapper mapper;

    @Inject
    public ItemRepositoryImpl(ItemPanacheRepository repository, ItemMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Item> persist(Item domain) {
        // Con flush: la consulta nativa que sube la existencia de la bodega no vacía la sesión y su clave foránea necesita el ítem ya insertado.
        return repository.persistAndFlush(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<Item> update(Item domain) {
        return repository.<ItemEntity>findById(domain.getId())
            .onItem().ifNotNull().transformToUni(entity -> {
                entity.categoriaId = domain.getCategoriaId();
                entity.descripcion = domain.getDescripcion();
                entity.precioUnitario = domain.getPrecioUnitario();
                entity.unidadMedida = domain.getUnidadMedida();
                entity.stockMinimo = domain.getStockMinimo();
                entity.activo = domain.isActivo();
                entity.actualizadoEn = Instant.now();
                return Uni.createFrom().item(mapper.toDomain(entity));
            });
    }

    @Override
    public Uni<Item> findById(UUID id) {
        return repository.<ItemEntity>findById(id)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Map<UUID, Item>> findAllById(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Uni.createFrom().item(Map.of());
        }
        return repository.<ItemEntity>find("id in ?1", ids).list().map(entidades -> entidades.stream()
            .map(mapper::toDomain).collect(Collectors.toMap(Item::getId, item -> item, (primero, segundo) -> primero)));
    }

    @Override
    public Uni<ResultadoPagina<Item>> findPaged(int page, int limit, FiltroItems filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("ruc", filtro.ruc())
            .igual("tipo", filtro.tipo() == null ? null : filtro.tipo().name())
            .igual("categoriaId", filtro.categoriaId())
            .igual("activo", filtro.activo())
            .cuando(filtro.stockBajo(), CONDICION_STOCK_BAJO)
            .cualquieraContiene(CAMPOS_TEXTO, filtro.texto());

        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<ItemEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();

        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }

    @Override
    public Uni<Integer> intentarReservar(UUID itemId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible - ?1, cantidadReservada = cantidadReservada + ?1, "
                + "actualizadoEn = ?2 where id = ?3 and tipo = 'PRODUCTO' and cantidadDisponible >= ?1",
            cantidad, Instant.now(), itemId);
    }

    @Override
    public Uni<Integer> confirmarReserva(UUID itemId, BigDecimal cantidad) {
        return repository.update(
            "cantidadReservada = cantidadReservada - ?1, actualizadoEn = ?2 where id = ?3",
            cantidad, Instant.now(), itemId);
    }

    @Override
    public Uni<Integer> liberarReserva(UUID itemId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible + ?1, cantidadReservada = cantidadReservada - ?1, "
                + "actualizadoEn = ?2 where id = ?3",
            cantidad, Instant.now(), itemId);
    }

    @Override
    public Uni<Integer> incrementarDisponible(UUID itemId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible + ?1, actualizadoEn = ?2 where id = ?3",
            cantidad, Instant.now(), itemId);
    }

    @Override
    public Uni<Integer> decrementarDisponible(UUID itemId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible - ?1, actualizadoEn = ?2 "
                + "where id = ?3 and cantidadDisponible >= ?1",
            cantidad, Instant.now(), itemId);
    }
}
