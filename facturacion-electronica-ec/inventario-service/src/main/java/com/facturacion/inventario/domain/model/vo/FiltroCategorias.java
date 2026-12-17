package com.facturacion.inventario.domain.model.vo;

import java.util.UUID;

/** Filtros opcionales del listado de categorías; {@code ruc} es siempre el de la api-key. */
public record FiltroCategorias(String ruc, UUID categoriaPadreId, Boolean activa, String texto) {
}
