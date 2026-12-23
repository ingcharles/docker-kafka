package com.facturacion.inventario.domain.model.vo;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

/** Lo que hay de un producto en todas las bodegas y lo que vale a su último costo promedio de cada bodega. */
public record ValoracionItem(UUID itemId, String codigoPrincipal, String descripcion, String unidadMedida,
        BigDecimal cantidadDisponible, BigDecimal valorTotal) {

    private static final int DECIMALES_COSTO = 6;

    /** Costo promedio ponderado entre bodegas (cero si no hay existencias). */
    public BigDecimal calcularCostoPromedio() {
        return cantidadDisponible.signum() == 0 ? BigDecimal.ZERO
            : valorTotal.divide(cantidadDisponible, DECIMALES_COSTO, RoundingMode.HALF_UP);
    }
}
