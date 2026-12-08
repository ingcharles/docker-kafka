package com.facturacion.inventario.domain.model.vo;

import java.util.UUID;

import com.facturacion.inventario.domain.model.enums.TipoItem;

/**
 * Filtros opcionales del listado de ítems (un valor vacío no filtra); {@code ruc} es siempre el de la api-key.
 *
 * @param texto     descripción, código principal o código auxiliar
 * @param stockBajo solo productos con cantidad disponible menor o igual al stock mínimo
 */
public record FiltroItems(String ruc, TipoItem tipo, UUID categoriaId, Boolean activo, Boolean stockBajo, String texto) {
}
