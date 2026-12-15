package com.facturacion.inventario.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.vo.FiltroBodegas;

public interface BodegaRepository {

    Uni<Bodega> persist(Bodega bodega);

    /** Cambia nombre, dirección y estado; el RUC y el código no cambian. */
    Uni<Bodega> update(Bodega bodega);

    Uni<Bodega> findById(UUID id);

    /** La bodega principal de la empresa, o null si todavía no tiene. */
    Uni<Bodega> findPrincipalByRuc(String ruc);

    Uni<Boolean> existePorRucYCodigo(String ruc, String codigo);

    /** Todas las bodegas de la empresa (son pocas): sirve para poner nombre a las existencias de un ítem. */
    Uni<List<Bodega>> findByRuc(String ruc);

    /** Quita la marca de principal a las demás bodegas de la empresa. */
    Uni<Integer> quitarPrincipalExcepto(String ruc, UUID bodegaId);

    Uni<ResultadoPagina<Bodega>> findPaged(int page, int limit, FiltroBodegas filtro, List<Orden> orden);
}
