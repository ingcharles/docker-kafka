package com.facturacion.inventario.application.dto;

import java.math.BigDecimal;

/** Los movimientos de kardex de un tipo en el período: cuántos, unidades y valor al costo registrado. */
public record MovimientoResumenResponse(String tipoMovimiento, long movimientos, BigDecimal cantidad, BigDecimal valor) {
}
