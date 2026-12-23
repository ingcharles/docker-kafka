package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Cuántos comprobantes hay en un estado y por cuánto. */
public record ConteoEstado(String estado, long cantidad, BigDecimal importeTotal) {
}
