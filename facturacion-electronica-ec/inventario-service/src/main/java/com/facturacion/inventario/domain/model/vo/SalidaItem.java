package com.facturacion.inventario.domain.model.vo;

import java.math.BigDecimal;
import java.util.UUID;

/** Lo que salió de un producto en un período (ventas) y su costo. */
public record SalidaItem(UUID itemId, String codigoPrincipal, String descripcion, BigDecimal cantidadSalida,
        BigDecimal valorSalida) {
}
