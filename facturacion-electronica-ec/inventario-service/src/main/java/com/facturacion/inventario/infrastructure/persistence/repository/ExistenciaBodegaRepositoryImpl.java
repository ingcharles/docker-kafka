package com.facturacion.inventario.infrastructure.persistence.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.domain.model.entity.ExistenciaBodega;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.ExistenciaBodegaEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.ExistenciaBodegaMapper;

@ApplicationScoped
public class ExistenciaBodegaRepositoryImpl implements ExistenciaBodegaRepository {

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
        // Suma a la existencia de la bodega; si el ítem todavía no estaba en ella, la crea con esa cantidad.
        return repository.update("cantidadDisponible = cantidadDisponible + ?1, actualizadoEn = ?2 where itemId = ?3 and bodegaId = ?4",
                cantidad, Instant.now(), itemId, bodegaId)
            .chain(filas -> filas > 0 ? Uni.createFrom().item(filas) : crearExistencia(itemId, bodegaId, cantidad));
    }

    private Uni<Integer> crearExistencia(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        ExistenciaBodegaEntity nueva = new ExistenciaBodegaEntity();
        nueva.id = UuidV7.generar();
        nueva.itemId = itemId;
        nueva.bodegaId = bodegaId;
        nueva.cantidadDisponible = cantidad;
        nueva.cantidadReservada = BigDecimal.ZERO;
        nueva.actualizadoEn = Instant.now();
        return repository.persistAndFlush(nueva).replaceWith(1);
    }

    @Override
    public Uni<Integer> decrementarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return repository.update(
            "cantidadDisponible = cantidadDisponible - ?1, actualizadoEn = ?2 "
                + "where itemId = ?3 and bodegaId = ?4 and cantidadDisponible >= ?1",
            cantidad, Instant.now(), itemId, bodegaId);
    }
}
