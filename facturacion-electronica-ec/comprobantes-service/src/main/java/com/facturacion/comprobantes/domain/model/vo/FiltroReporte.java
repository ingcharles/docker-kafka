package com.facturacion.comprobantes.domain.model.vo;

import java.time.Instant;

import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;

/**
 * Filtros de un reporte. {@code desde} es inclusivo y {@code hasta} exclusivo (inicio del día siguiente al último día
 * pedido, en hora de Ecuador). {@code empresaRuc} es siempre el de la api-key; {@code establecimiento} y
 * {@code puntoEmision} son opcionales (o los de la api-key, si viene acotada). {@code tipo} es opcional.
 */
public record FiltroReporte(String empresaRuc, Instant desde, Instant hasta, String establecimiento, String puntoEmision,
        TipoComprobante tipo) {
}
