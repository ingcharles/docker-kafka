package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Lo vendido de un producto o servicio (por código principal de la línea). */
public record VentaItem(String codigo, String descripcion, BigDecimal cantidad, BigDecimal totalSinImpuestos, long comprobantes) {
}
