package com.facturacion.inventario.domain.model.vo;

import java.math.BigDecimal;

/** Movimientos del kárdex de un período para un tipo de movimiento. */
public record MovimientoResumen(String tipoMovimiento, long movimientos, BigDecimal cantidad, BigDecimal valor) {
}
