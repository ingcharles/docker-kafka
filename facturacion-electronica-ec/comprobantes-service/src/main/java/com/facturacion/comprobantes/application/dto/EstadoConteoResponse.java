package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;

/** Cuántos comprobantes hay en un estado y cuánto suman. */
public record EstadoConteoResponse(String estado, long cantidad, BigDecimal importeTotal) {
}
