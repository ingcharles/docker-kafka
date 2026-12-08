package com.facturacion.firma.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.firma.domain.model.entity.Establecimiento;

public interface EstablecimientoRepository {

    Uni<Establecimiento> persist(Establecimiento establecimiento);

    Uni<Establecimiento> update(Establecimiento establecimiento);

    Uni<Establecimiento> findById(UUID id);

    /** Una página, ordenada y cortada por la base. */
    Uni<ResultadoPagina<Establecimiento>> findPagedByEmpresaId(int page, int limit, UUID empresaId, List<Orden> orden);

    Uni<Boolean> existsByEmpresaIdAndCodigo(UUID empresaId, String codigo);
}
