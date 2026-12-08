package com.facturacion.orquestacion.domain.model.vo;

import java.time.Instant;

import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;

/**
 * Filtros opcionales del listado de sagas; {@code empresaRuc} es siempre el de la api-key.
 * {@code desde} se incluye y {@code hasta} se excluye (se compara con la fecha de creación).
 *
 * @param claveAcceso empieza con ese texto
 */
public record FiltroSagas(String empresaRuc, EstadoSaga estado, Instant desde, Instant hasta, String claveAcceso) {
}
