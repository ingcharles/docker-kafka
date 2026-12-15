package com.facturacion.inventario.domain.model.vo;

/** Filtros opcionales del listado de bodegas; {@code ruc} es siempre el de la api-key. */
public record FiltroBodegas(String ruc, Boolean activa, String texto) {
}
