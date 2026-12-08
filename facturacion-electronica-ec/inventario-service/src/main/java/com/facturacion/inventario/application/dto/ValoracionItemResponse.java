package com.facturacion.inventario.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

/** Un producto con su existencia valorada al costo promedio vigente del kardex. */
public record ValoracionItemResponse(UUID itemId, String codigoPrincipal, String descripcion, String unidadMedida,
        BigDecimal cantidadDisponible, BigDecimal costoPromedio, BigDecimal valorTotal) {
}
