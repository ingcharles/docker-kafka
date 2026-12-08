package com.facturacion.firma.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.firma.domain.model.entity.PuntoEmision;

public interface PuntoEmisionRepository {

    Uni<PuntoEmision> persist(PuntoEmision puntoEmision);

    Uni<PuntoEmision> update(PuntoEmision puntoEmision);

    Uni<PuntoEmision> findById(UUID id);

    /** Una página, ordenada y cortada por la base. */
    Uni<ResultadoPagina<PuntoEmision>> findPagedByEstablecimientoId(int page, int limit, UUID establecimientoId, List<Orden> orden);

    Uni<Boolean> existsByEstablecimientoIdAndCodigo(UUID establecimientoId, String codigo);
}
