package com.facturacion.inventario.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.domain.model.entity.Categoria;
import com.facturacion.inventario.domain.model.vo.FiltroCategorias;

public interface CategoriaRepository {

    Uni<Categoria> persist(Categoria categoria);

    Uni<Categoria> update(Categoria categoria);

    Uni<Categoria> findById(UUID id);

    /** Categorías de una empresa. */
    Uni<ResultadoPagina<Categoria>> findPaged(int page, int limit, FiltroCategorias filtro, List<Orden> orden);
}
