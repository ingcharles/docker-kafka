package com.facturacion.inventario.application.dto;

import java.math.BigDecimal;

import com.facturacion.commons.paging.PaginadoResponse;

/** Valor del inventario de la empresa (todos los productos activos) y la página pedida de productos, de mayor a menor valor. */
public record ValoracionInventarioResponse(BigDecimal valorTotal, PaginadoResponse<ValoracionItemResponse> items) {
}
