package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;

import io.quarkus.hibernate.reactive.panache.PanacheQuery;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;
import com.facturacion.comprobantes.domain.repository.SuscripcionRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ConsumoSuscripcionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PagoSuscripcionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.SuscripcionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.SuscripcionMapper;

@ApplicationScoped
public class SuscripcionRepositoryImpl implements SuscripcionRepository {

    private static final String CAMPO_CREADO_EN = "creadoEn";
    private static final String CON_CUPO = "(comprobantesIncluidos is null or consumidos < comprobantesIncluidos)";
    private static final String VIGENTES = "ruc = ?1 and estado = ?2 and vigenteHasta >= ?3 order by vigenteHasta, creadoEn";
    private static final String CUBREN_LA_EMISION = "ruc = ?1 and estado = ?2 and vigenteHasta >= ?3 "
        + "and (establecimiento is null or establecimiento = ?4) and " + CON_CUPO
        + " order by case when vigenteDesde > ?3 then 1 else 0 end, case when establecimiento is null then 1 else 0 end, "
        + "vigenteHasta, creadoEn";

    private final SuscripcionPanacheRepository repository;
    private final PagoSuscripcionPanacheRepository pagos;
    private final ConsumoSuscripcionPanacheRepository consumos;
    private final SuscripcionMapper mapper;

    @Inject
    public SuscripcionRepositoryImpl(SuscripcionPanacheRepository repository, PagoSuscripcionPanacheRepository pagos,
            ConsumoSuscripcionPanacheRepository consumos, SuscripcionMapper mapper) {
        this.repository = repository;
        this.pagos = pagos;
        this.consumos = consumos;
        this.mapper = mapper;
    }

    @Override
    public Uni<Suscripcion> persist(Suscripcion suscripcion) {
        return repository.persist(mapper.toEntity(suscripcion)).map(mapper::toDomain);
    }

    @Override
    public Uni<Suscripcion> update(Suscripcion suscripcion) {
        return repository.findById(suscripcion.getId()).map(entity -> {
            mapper.copiar(suscripcion, entity);
            return mapper.toDomain(entity);
        });
    }

    @Override
    public Uni<Suscripcion> findById(UUID id) {
        return repository.findById(id).map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Suscripcion> findParaModificar(UUID id) {
        return repository.findById(id, LockModeType.PESSIMISTIC_WRITE)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<Suscripcion>> findPaged(FiltroSuscripciones filtro, int page, int limit) {
        List<String> condiciones = new ArrayList<>();
        Map<String, Object> parametros = new HashMap<>();
        if (filtro.ruc() != null) {
            condiciones.add("ruc = :ruc");
            parametros.put("ruc", filtro.ruc());
        }
        if (filtro.estado() != null) {
            condiciones.add("estado = :estado");
            parametros.put("estado", filtro.estado());
        }
        Sort orden = Sort.descending(CAMPO_CREADO_EN);
        PanacheQuery<SuscripcionEntity> consulta = (condiciones.isEmpty() ? repository.findAll(orden)
            : repository.find(String.join(" and ", condiciones), orden, parametros)).page(Page.of(page, limit));
        return consulta.list().chain(entidades -> consulta.count()
            .map(total -> new ResultadoPagina<>(entidades.stream().map(mapper::toDomain).toList(), total)));
    }

    @Override
    public Uni<List<Suscripcion>> findVigentes(String ruc, LocalDate hoy) {
        return repository.list(VIGENTES, ruc, EstadoSuscripcion.ACTIVA, hoy)
            .map(entidades -> entidades.stream().map(mapper::toDomain).toList());
    }

    @Override
    public Uni<List<Suscripcion>> findConCupo(String ruc, String establecimiento, LocalDate hoy) {
        return repository.list(CUBREN_LA_EMISION, ruc, EstadoSuscripcion.ACTIVA, hoy, establecimiento)
            .map(entidades -> entidades.stream().map(mapper::toDomain).toList());
    }

    @Override
    public Uni<Integer> sumarConsumo(UUID id) {
        return repository.update("consumidos = consumidos + 1 where id = ?1 and estado = ?2 and " + CON_CUPO,
            id, EstadoSuscripcion.ACTIVA);
    }

    @Override
    public Uni<Integer> restarConsumo(UUID id) {
        return repository.update("consumidos = consumidos - 1 where id = ?1 and consumidos > 0", id);
    }

    @Override
    public Uni<Integer> reprogramar(Suscripcion suscripcion) {
        return repository.update("vigenteDesde = ?1, vigenteHasta = ?2, actualizadoEn = ?3 where id = ?4",
            suscripcion.getVigenteDesde(), suscripcion.getVigenteHasta(), suscripcion.getActualizadoEn(), suscripcion.getId());
    }

    @Override
    public Uni<PagoSuscripcion> persistPago(PagoSuscripcion pago) {
        return pagos.persist(mapper.toEntity(pago)).map(mapper::toDomain);
    }

    @Override
    public Uni<List<PagoSuscripcion>> findPagos(UUID suscripcionId) {
        return pagos.list("suscripcionId", Sort.descending(CAMPO_CREADO_EN), suscripcionId)
            .map(entidades -> entidades.stream().map((PagoSuscripcionEntity entity) -> mapper.toDomain(entity)).toList());
    }

    @Override
    public Uni<Void> registrarConsumo(UUID suscripcionId, UUID comprobanteId, Instant ahora) {
        ConsumoSuscripcionEntity consumo = new ConsumoSuscripcionEntity();
        consumo.id = UuidV7.generar();
        consumo.suscripcionId = suscripcionId;
        consumo.comprobanteId = comprobanteId;
        consumo.consumidoEn = ahora;
        return consumos.persist(consumo).replaceWithVoid();
    }

    @Override
    public Uni<UUID> devolverConsumo(UUID comprobanteId, Instant ahora) {
        return consumos.find("comprobanteId = ?1 and devueltoEn is null", comprobanteId)
            .<ConsumoSuscripcionEntity>firstResult()
            .map(consumo -> {
                if (consumo == null) {
                    return null;
                }
                consumo.devueltoEn = ahora;
                return consumo.suscripcionId;
            });
    }
}
