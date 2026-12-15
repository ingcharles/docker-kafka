package com.facturacion.inventario.domain.model.vo;

import java.time.Instant;
import java.util.UUID;

import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;

/** Filtros opcionales de los movimientos de un ítem; {@code desde} se incluye y {@code hasta} se excluye. */
public record FiltroKardex(UUID itemId, UUID bodegaId, TipoMovimientoKardex tipoMovimiento, Instant desde, Instant hasta) {
}
