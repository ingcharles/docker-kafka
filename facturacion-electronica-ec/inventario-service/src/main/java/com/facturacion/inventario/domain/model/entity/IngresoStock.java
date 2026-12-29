package com.facturacion.inventario.domain.model.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.facturacion.inventario.domain.model.enums.EstadoIngresoStock;
import com.facturacion.inventario.domain.model.enums.TipoIngresoStock;

/** Mercadería que un comprobante ingresó a una bodega. */
public record IngresoStock(UUID id, UUID comprobanteId, UUID comprobanteOrigenId, UUID itemId, UUID bodegaId,
        BigDecimal cantidad, BigDecimal costoUnitario, TipoIngresoStock tipo, EstadoIngresoStock estado, Instant creadoEn) {
}
