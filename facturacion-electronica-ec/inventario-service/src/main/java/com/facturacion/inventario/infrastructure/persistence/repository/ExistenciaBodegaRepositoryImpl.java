package com.facturacion.inventario.infrastructure.persistence.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.inventario.domain.model.entity.ExistenciaBodega;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.ExistenciaBodegaEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.ExistenciaBodegaMapper;

@ApplicationScoped
public class ExistenciaBodegaRepositoryImpl implements ExistenciaBodegaRepository {

    /** Suma a la existencia o la crea si la bodega todavía no tenía el ítem (dos entradas simultáneas no chocan). */
    private static final String SQL_INCREMENTAR = "insert into existencia_bodega "
        + "(id, item_id, bodega_id, cantidad_disponible, cantidad_reservada, actualizado_en) "
        + "values (generar_uuid_v7(), ?1, ?2, ?3, 0, ?4) "
        + "on conflict (item_id, bodega_id) do update set "
        + "cantidad_disponible = existencia_bodega.cantidad_disponible + excluded.cantidad_disponible, "
        + "actualizado_en = excluded.actualizado_en";

    private final ExistenciaBodegaPanacheRepository repository;
    private final ExistenciaBodegaMapper mapper;

    @Inject
    public ExistenciaBodegaRepositoryImpl(ExistenciaBodegaPanacheRepository repository, ExistenciaBodegaMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<List<ExistenciaBodega>> findByItemId(UUID itemId) {
        return repository.find("itemId = ?1", itemId).<ExistenciaBodegaEntity>list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<Integer> intentarReservar(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible - ?1, cantidadReservada = cantidadReservada + ?1, actualizadoEn = ?2 "
                + "where itemId = ?3 and bodegaId = ?4 and cantidadDisponible >= ?1",
            cantidad, Instant.now(), itemId, bodegaId);
    }

    @Override
    public Uni<Integer> confirmarReserva(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return repository.update(
            "cantidadReservada = cantidadReservada - ?1, actualizadoEn = ?2 where itemId = ?3 and bodegaId = ?4",
            cantidad, Instant.now(), itemId, bodegaId);
    }

    @Override
    public Uni<Integer> liberarReserva(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible + ?1, cantidadReservada = cantidadReservada - ?1, actualizadoEn = ?2 "
                + "where itemId = ?3 and bodegaId = ?4",
            cantidad, Instant.now(), itemId, bodegaId);
    }

    @Override
    public Uni<Integer> incrementarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return Panache.getSession().chain(sesion -> sesion.createNativeQuery(SQL_INCREMENTAR)
            .setParameter(1, itemId)
            .setParameter(2, bodegaId)
            .setParameter(3, cantidad)
            .setParameter(4, Instant.now())
            .executeUpdate());
    }

    @Override
    public Uni<Integer> decrementarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible - ?1, actualizadoEn = ?2 "
                + "where itemId = ?3 and bodegaId = ?4 and cantidadDisponible >= ?1",
            cantidad, Instant.now(), itemId, bodegaId);
    }
}
