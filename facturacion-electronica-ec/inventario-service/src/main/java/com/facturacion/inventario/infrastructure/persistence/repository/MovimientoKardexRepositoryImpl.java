package com.facturacion.inventario.infrastructure.persistence.repository;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.MovimientoKardex;
import com.facturacion.inventario.domain.model.vo.FiltroKardex;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;
import com.facturacion.inventario.domain.repository.MovimientoKardexRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.MovimientoKardexEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.MovimientoKardexMapper;

@ApplicationScoped
public class MovimientoKardexRepositoryImpl implements MovimientoKardexRepository {

    private final MovimientoKardexPanacheRepository repository;
    private final MovimientoKardexMapper mapper;

    @Inject
    public MovimientoKardexRepositoryImpl(MovimientoKardexPanacheRepository repository,
            MovimientoKardexMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<MovimientoKardex> persist(MovimientoKardex domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<MovimientoKardex> findUltimoByItemIdYBodegaId(UUID itemId, UUID bodegaId) {
        return repository.find("itemId = ?1 and bodegaId = ?2", Sort.descending("creadoEn"), itemId, bodegaId)
            .<MovimientoKardexEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<MovimientoKardex> findSalida(UUID itemId, UUID bodegaId, String referencia) {
        return repository.find("itemId = ?1 and bodegaId = ?2 and tipoMovimiento = ?3 and referenciaDocumento like ?4",
                Sort.descending("creadoEn"), itemId, bodegaId, TipoMovimientoKardex.SALIDA.name(), "%" + referencia)
            .<MovimientoKardexEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<MovimientoKardex>> findPagedByItemId(FiltroKardex filtro, int page, int limit,
            List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("itemId", filtro.itemId())
            .igual("bodegaId", filtro.bodegaId())
            .igual("tipoMovimiento", filtro.tipoMovimiento() == null ? null : filtro.tipoMovimiento().name())
            .desde("creadoEn", filtro.desde())
            .antesDe("creadoEn", filtro.hasta());
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros())
            .page(Page.of(page, limit));
        Uni<List<MovimientoKardexEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();

        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }
}
