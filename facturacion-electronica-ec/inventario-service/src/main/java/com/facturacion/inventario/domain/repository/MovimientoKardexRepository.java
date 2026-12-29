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

    /** El último movimiento de un ítem en una bodega es la fuente de verdad de su saldo actual (cantidad y costo promedio). */
    Uni<MovimientoKardex> findUltimoByItemIdYBodegaId(UUID itemId, UUID bodegaId);

    /** La salida por venta cuya referencia termina en esa, o { null}. */
    Uni<MovimientoKardex> findSalida(UUID itemId, UUID bodegaId, String referencia);

    Uni<ResultadoPagina<MovimientoKardex>> findPagedByItemId(FiltroKardex filtro, int page, int limit, List<Orden> orden);
}
