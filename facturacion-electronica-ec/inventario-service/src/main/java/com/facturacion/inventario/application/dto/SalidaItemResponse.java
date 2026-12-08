package com.facturacion.inventario.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

/** Un producto con lo que salió de bodega en el período (ventas): los de mayor salida son los de más rotación. */
public record SalidaItemResponse(UUID itemId, String codigoPrincipal, String descripcion, BigDecimal cantidadSalida,
        BigDecimal valorSalida) {
}
