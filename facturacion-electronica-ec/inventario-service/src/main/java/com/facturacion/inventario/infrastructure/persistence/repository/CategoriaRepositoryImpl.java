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
import com.facturacion.inventario.domain.model.entity.Categoria;
import com.facturacion.inventario.domain.model.vo.FiltroCategorias;
import com.facturacion.inventario.domain.repository.CategoriaRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.CategoriaEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.CategoriaMapper;

@ApplicationScoped
public class CategoriaRepositoryImpl implements CategoriaRepository {

    private static final List<String> CAMPOS_TEXTO = List.of("nombre", "descripcion");

    private final CategoriaPanacheRepository repository;
    private final CategoriaMapper mapper;

    @Inject
    public CategoriaRepositoryImpl(CategoriaPanacheRepository repository, CategoriaMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Categoria> persist(Categoria domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<Categoria> update(Categoria domain) {
        return repository.<CategoriaEntity>findById(domain.getId())
            .onItem().ifNotNull().transformToUni(entity -> {
                entity.nombre = domain.getNombre();
                entity.categoriaPadreId = domain.getCategoriaPadreId();
                entity.descripcion = domain.getDescripcion();
                entity.activa = domain.isActiva();
                return Uni.createFrom().item(mapper.toDomain(entity));
            });
    }

    @Override
    public Uni<Categoria> findById(UUID id) {
        return repository.<CategoriaEntity>findById(id)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<Categoria>> findPaged(int page, int limit, FiltroCategorias filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("ruc", filtro.ruc())
            .igual("categoriaPadreId", filtro.categoriaPadreId())
            .igual("activa", filtro.activa())
            .cualquieraContiene(CAMPOS_TEXTO, filtro.texto());
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<CategoriaEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();

        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }
}
