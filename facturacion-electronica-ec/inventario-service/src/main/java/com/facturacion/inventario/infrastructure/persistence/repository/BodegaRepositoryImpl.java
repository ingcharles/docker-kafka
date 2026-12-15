package com.facturacion.inventario.infrastructure.persistence.repository;

import java.time.Instant;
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
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.vo.FiltroBodegas;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.BodegaEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.BodegaMapper;

@ApplicationScoped
public class BodegaRepositoryImpl implements BodegaRepository {

    private static final List<String> CAMPOS_TEXTO = List.of("codigo", "nombre", "direccion");

    private final BodegaPanacheRepository repository;
    private final BodegaMapper mapper;

    @Inject
    public BodegaRepositoryImpl(BodegaPanacheRepository repository, BodegaMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Bodega> persist(Bodega domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<Bodega> update(Bodega domain) {
        return repository.<BodegaEntity>findById(domain.getId())
            .onItem().ifNotNull().transform(entity -> {
                entity.nombre = domain.getNombre();
                entity.direccion = domain.getDireccion();
                entity.activa = domain.isActiva();
                entity.esPrincipal = domain.isEsPrincipal();
                entity.actualizadoEn = domain.getActualizadoEn();
                return mapper.toDomain(entity);
            });
    }

    @Override
    public Uni<Bodega> findById(UUID id) {
        return repository.<BodegaEntity>findById(id).map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Bodega> findPrincipalByRuc(String ruc) {
        return repository.find("ruc = ?1 and esPrincipal = true", ruc).<BodegaEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Boolean> existePorRucYCodigo(String ruc, String codigo) {
        return repository.count("ruc = ?1 and codigo = ?2", ruc, codigo).map(total -> total > 0);
    }

    @Override
    public Uni<List<Bodega>> findByRuc(String ruc) {
        return repository.find("ruc = ?1", ruc).<BodegaEntity>list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<Integer> quitarPrincipalExcepto(String ruc, UUID bodegaId) {
        return repository.update("esPrincipal = false, actualizadoEn = ?3 where ruc = ?1 and id <> ?2 and esPrincipal = true",
            ruc, bodegaId, Instant.now());
    }

    @Override
    public Uni<ResultadoPagina<Bodega>> findPaged(int page, int limit, FiltroBodegas filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("ruc", filtro.ruc())
            .igual("activa", filtro.activa())
            .cualquieraContiene(CAMPOS_TEXTO, filtro.texto());
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<BodegaEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();
        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }
}
