package com.facturacion.comprobantes.application.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Un ítem de inventario y la cantidad que mueve el comprobante: vende (factura), devuelve (nota de crédito) o compra
 * (liquidación de compra).
 *
 * @param costoUnitario solo en la liquidación de compra: a cuánto se compró, sin impuestos
 */
public record ItemCantidadEvento(UUID itemId, BigDecimal cantidad, BigDecimal costoUnitario) {
}
