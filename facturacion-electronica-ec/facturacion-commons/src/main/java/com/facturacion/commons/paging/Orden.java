package com.facturacion.commons.paging;

/** Un criterio de orden ya validado: el campo (de una lista blanca del recurso) y su dirección. */
public record Orden(String campo, boolean ascendente) {
}
