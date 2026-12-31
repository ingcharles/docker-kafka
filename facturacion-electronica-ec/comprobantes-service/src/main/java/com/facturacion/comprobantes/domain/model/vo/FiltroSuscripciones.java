package com.facturacion.comprobantes.domain.model.vo;

import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;

/** Cada criterio es opcional ({@code null} = todos). */
public record FiltroSuscripciones(String ruc, EstadoSuscripcion estado) {
}
