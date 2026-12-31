package com.facturacion.comprobantes.domain.repository;

import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.entity.EstablecimientoLocal;

public interface EstablecimientoLocalRepository {

    /** Upsert por (ruc, codigo) — se llama al recibir EstablecimientoRegistrado/Actualizado desde Kafka. */
    Uni<EstablecimientoLocal> insertarOActualizar(EstablecimientoLocal establecimiento);

    Uni<EstablecimientoLocal> findByRucAndCodigo(String ruc, String codigo);

    /** Los activos de la empresa, por código. */
    Uni<List<EstablecimientoLocal>> findActivosByRuc(String ruc);
}
