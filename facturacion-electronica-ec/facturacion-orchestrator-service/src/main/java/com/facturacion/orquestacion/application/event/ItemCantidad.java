package com.facturacion.orquestacion.application.event;

import java.math.BigDecimal;
import java.util.UUID;

/** Un ítem de inventario, la cantidad que mueve el comprobante y, en una compra, su costo. Misma forma que {@code ItemCantidadPayload} de inventario-service. */
public record ItemCantidad(UUID itemId, BigDecimal cantidad, BigDecimal costoUnitario) {
}
