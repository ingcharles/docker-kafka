package com.facturacion.comprobantes.domain.repository;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.vo.Plan;

public interface PlanRepository {

    Uni<Plan> findByCodigo(String codigo);
}
