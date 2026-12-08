package com.facturacion.inventario.domain.model.vo;

import com.facturacion.inventario.domain.model.enums.TipoCategoria;

/** Filtros opcionales del listado de categorías; {@code ruc} es siempre el de la api-key. */
public record FiltroCategorias(String ruc, TipoCategoria tipo, Boolean activa, String texto) {
}
