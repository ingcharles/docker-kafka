package com.facturacion.firma.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.firma.domain.model.entity.ConfiguracionEmpresa;

public interface ConfiguracionEmpresaRepository {

    /** Inserta o actualiza el valor de esa clave para esa empresa (upsert por el índice único empresa_id+clave). */
    Uni<ConfiguracionEmpresa> insertarOActualizar(UUID empresaId, String clave, String valor);

    /** Una página, ordenada y cortada por la base. */
    Uni<ResultadoPagina<ConfiguracionEmpresa>> findPagedByEmpresaId(int page, int limit, UUID empresaId, List<Orden> orden);

    Uni<ConfiguracionEmpresa> findByEmpresaIdAndClave(UUID empresaId, String clave);

    Uni<Boolean> deleteByEmpresaIdAndClave(UUID empresaId, String clave);
}
