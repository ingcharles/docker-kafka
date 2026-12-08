package com.facturacion.orquestacion.infrastructure.persistence.repository;

import java.time.Instant;
import java.util.ArrayList;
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
import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.domain.model.vo.FiltroSagas;
import com.facturacion.orquestacion.domain.repository.InstanciaSagaRepository;
import com.facturacion.orquestacion.infrastructure.persistence.entity.InstanciaSagaEntity;
import com.facturacion.orquestacion.infrastructure.persistence.mapper.InstanciaSagaMapper;

@ApplicationScoped
public class InstanciaSagaRepositoryImpl implements InstanciaSagaRepository {

    private final InstanciaSagaPanacheRepository repository;
    private final InstanciaSagaMapper mapper;

    @Inject
    public InstanciaSagaRepositoryImpl(InstanciaSagaPanacheRepository repository, InstanciaSagaMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<InstanciaSaga> persist(InstanciaSaga domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<InstanciaSaga> findById(UUID comprobanteId) {
        return repository.findById(comprobanteId).map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<InstanciaSaga>> findPaged(int page, int limit, FiltroSagas filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("empresaRuc", filtro.empresaRuc())
            .igual("state", filtro.estado() == null ? null : filtro.estado().name())
            .desde("createdAt", filtro.desde())
            .antesDe("createdAt", filtro.hasta())
            .empiezaCon("claveAcceso", filtro.claveAcceso());
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<InstanciaSagaEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();
        return Uni.combine().all().unis(itemsUni, countUni).asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }

    @Override
    public Uni<InstanciaSaga> transicionarEstado(UUID comprobanteId, EstadoSaga estadoDestino, String failureReason,
            EstadoSaga... allowedFrom) {
        List<String> allowedNames = new ArrayList<>();
        for (EstadoSaga state : allowedFrom) {
            allowedNames.add(state.name());
        }
        return repository.update("state = ?1, failureReason = coalesce(?2, failureReason), updatedAt = ?3 "
                + "where id = ?4 and state in ?5", estadoDestino.name(), failureReason, Instant.now(), comprobanteId, allowedNames)
            .chain(rowsUpdated -> rowsUpdated == 0
                ? Uni.createFrom().nullItem()
                : findById(comprobanteId));
    }

    @Override
    public Uni<InstanciaSaga> transicionarEstadoLimpiandoMotivo(UUID comprobanteId, EstadoSaga estadoDestino,
            EstadoSaga... allowedFrom) {
        List<String> allowedNames = new ArrayList<>();
        for (EstadoSaga state : allowedFrom) {
            allowedNames.add(state.name());
        }
        return repository.update("state = ?1, failureReason = null, updatedAt = ?2 where id = ?3 and state in ?4",
                estadoDestino.name(), Instant.now(), comprobanteId, allowedNames)
            .chain(rowsUpdated -> rowsUpdated == 0
                ? Uni.createFrom().nullItem()
                : findById(comprobanteId));
    }

    @Override
    public Uni<List<InstanciaSaga>> findByEstados(List<EstadoSaga> estados, int limite) {
        List<String> nombres = estados.stream().map(EstadoSaga::name).collect(Collectors.toList());
        return repository.find("state in ?1", Sort.ascending("updatedAt"), nombres).page(Page.ofSize(limite)).list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<InstanciaSaga> registrarReintento(UUID comprobanteId, EstadoSaga estadoActual, int reintentosLeidos) {
        return repository.update("reintentos = reintentos + 1, updatedAt = ?1 where id = ?2 and state = ?3 and reintentos = ?4",
                Instant.now(), comprobanteId, estadoActual.name(), reintentosLeidos)
            .chain(filas -> filas == 0 ? Uni.createFrom().nullItem() : findById(comprobanteId));
    }

    @Override
    public Uni<List<InstanciaSaga>> findPendientesDeNotificacion(Instant fallidasAntesDe, Instant sinRespuestaAntesDe,
            int maxIntentos, int limite) {
        return repository.find("(state = ?1 and reintentosNotificacion < ?2 and updatedAt <= ?3) "
                + "or (state = ?4 and notificacionEsperada = true and updatedAt <= ?5)",
                Sort.ascending("updatedAt"), EstadoSaga.NOTIFICACION_FALLIDA.name(), maxIntentos, fallidasAntesDe,
                EstadoSaga.AUTORIZADO.name(), sinRespuestaAntesDe)
            .page(Page.ofSize(limite)).list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<InstanciaSaga> registrarReenvioAutomatico(UUID comprobanteId, int maxIntentos) {
        return repository.update("state = ?1, reintentosNotificacion = reintentosNotificacion + 1, updatedAt = ?2 "
                + "where id = ?3 and state = ?4 and reintentosNotificacion < ?5",
                EstadoSaga.AUTORIZADO.name(), Instant.now(), comprobanteId, EstadoSaga.NOTIFICACION_FALLIDA.name(),
                maxIntentos)
            .chain(filas -> filas == 0 ? Uni.createFrom().nullItem() : findById(comprobanteId));
    }
}
