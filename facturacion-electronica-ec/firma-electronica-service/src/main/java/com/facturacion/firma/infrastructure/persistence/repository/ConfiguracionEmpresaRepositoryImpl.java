package com.facturacion.firma.infrastructure.persistence.repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Page;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.firma.domain.model.entity.ConfiguracionEmpresa;
import com.facturacion.firma.domain.repository.ConfiguracionEmpresaRepository;
import com.facturacion.firma.infrastructure.persistence.entity.ConfiguracionEmpresaEntity;
import com.facturacion.firma.infrastructure.persistence.mapper.ConfiguracionEmpresaMapper;

@ApplicationScoped
public class ConfiguracionEmpresaRepositoryImpl implements ConfiguracionEmpresaRepository {

    private final ConfiguracionEmpresaPanacheRepository repository;
    private final ConfiguracionEmpresaMapper mapper;

    @Inject
    public ConfiguracionEmpresaRepositoryImpl(ConfiguracionEmpresaPanacheRepository repository,
            ConfiguracionEmpresaMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<ConfiguracionEmpresa> insertarOActualizar(UUID empresaId, String clave, String valor) {
        return repository.find("empresaId = ?1 and clave = ?2", empresaId, clave)
            .<ConfiguracionEmpresaEntity>firstResult()
            .onItem().transformToUni(existente -> {
                if (existente != null) {
                    existente.valor = valor;
                    existente.actualizadoEn = Instant.now();
                    return Uni.createFrom().item(mapper.toDomain(existente));
                }
                Instant ahora = Instant.now();
                ConfiguracionEmpresa nueva = new ConfiguracionEmpresa(UuidV7.generar(), empresaId, clave, valor,
                    ahora, ahora);
                return repository.persist(mapper.toEntity(nueva)).map(mapper::toDomain);
            });
    }

    @Override
    public Uni<ResultadoPagina<ConfiguracionEmpresa>> findPagedByEmpresaId(int page, int limit, UUID empresaId, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql().igual("empresaId", empresaId);
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<ConfiguracionEmpresaEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();
        return Uni.combine().all().unis(itemsUni, countUni).asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()), tuple.getItem2()));
    }

    @Override
    public Uni<ConfiguracionEmpresa> findByEmpresaIdAndClave(UUID empresaId, String clave) {
        return repository.find("empresaId = ?1 and clave = ?2", empresaId, clave)
            .<ConfiguracionEmpresaEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Boolean> deleteByEmpresaIdAndClave(UUID empresaId, String clave) {
        return repository.delete("empresaId = ?1 and clave = ?2", empresaId, clave)
            .map(borrados -> borrados > 0);
    }
}
