package com.facturacion.comprobantes.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Cliente;
import com.facturacion.comprobantes.domain.model.vo.FiltroClientes;

public interface ClienteRepository {

    Uni<Cliente> persist(Cliente cliente);

    Uni<Cliente> update(Cliente cliente);

    Uni<Cliente> findById(UUID id);

    /** El cliente de una empresa con esa identificación, o {@code null}. */
    Uni<Cliente> findByEmpresaYIdentificacion(String empresaRuc, String identificacion);

    Uni<ResultadoPagina<Cliente>> findPaged(int page, int limit, FiltroClientes filtro, List<Orden> orden);
}
