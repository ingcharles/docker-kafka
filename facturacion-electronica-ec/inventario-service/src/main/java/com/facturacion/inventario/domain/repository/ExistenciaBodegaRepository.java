package com.facturacion.inventario.domain.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.inventario.domain.model.entity.ExistenciaBodega;

/**
 * Existencia de un ítem por bodega. Las operaciones son UPDATE atómicos con la condición dentro de la sentencia (igual que
 * las de {@link ItemRepository}, que mantiene el total del ítem): devuelven las filas afectadas, 0 si no había suficiente.
 */
public interface ExistenciaBodegaRepository {

    Uni<List<ExistenciaBodega>> findByItemId(UUID itemId);

    /** Pasa cantidad de disponible a reservada, solo si hay suficiente disponible en esa bodega. */
    Uni<Integer> intentarReservar(UUID itemId, UUID bodegaId, BigDecimal cantidad);

    /** La venta se confirmó: la cantidad deja de estar reservada. */
    Uni<Integer> confirmarReserva(UUID itemId, UUID bodegaId, BigDecimal cantidad);

    /** La reserva se deshace: la cantidad vuelve a estar disponible. */
    Uni<Integer> liberarReserva(UUID itemId, UUID bodegaId, BigDecimal cantidad);

    /** Entradas, ajustes positivos y traspasos de llegada; crea la existencia si la bodega todavía no tenía el ítem. */
    Uni<Integer> incrementarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad);

    /** Ajustes negativos y traspasos de salida: solo si hay suficiente disponible. */
    Uni<Integer> decrementarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad);
}
