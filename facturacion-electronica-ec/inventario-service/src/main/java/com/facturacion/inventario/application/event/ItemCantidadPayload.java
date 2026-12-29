package com.facturacion.inventario.application.event;

import java.math.BigDecimal;
import java.util.UUID;

/** Ítem y cantidad de un comando de stock; {@code bodegaId} es opcional y, si no viene, se usa la bodega principal de la empresa. */
public record ItemCantidadPayload(UUID itemId, BigDecimal cantidad, UUID bodegaId, BigDecimal costoUnitario) {
}
