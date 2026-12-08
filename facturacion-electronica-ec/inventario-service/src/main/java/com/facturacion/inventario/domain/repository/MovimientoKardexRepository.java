package com.facturacion.inventario.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.MovimientoKardex;
import com.facturacion.inventario.domain.model.vo.FiltroKardex;

public interface MovimientoKardexRepository {

    Uni<MovimientoKardex> persist(MovimientoKardex movimiento);

    /** El último movimiento registrado es la fuente de verdad del saldo actual (cantidad y costo promedio). */
    Uni<MovimientoKardex> findUltimoByItemId(UUID itemId);

    Uni<ResultadoPagina<MovimientoKardex>> findPagedByItemId(FiltroKardex filtro, int page, int limit, List<Orden> orden);
}
