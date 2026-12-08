package com.facturacion.inventario.application.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.validation.Valid;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.application.dto.ActualizarCategoriaRequest;
import com.facturacion.inventario.application.dto.CategoriaResponse;
import com.facturacion.inventario.application.dto.CrearCategoriaRequest;
import com.facturacion.inventario.application.mapper.CategoriaResponseMapper;
import com.facturacion.inventario.domain.model.entity.Categoria;
import com.facturacion.inventario.domain.model.enums.TipoCategoria;
import com.facturacion.inventario.domain.model.vo.FiltroCategorias;
import com.facturacion.inventario.domain.repository.CategoriaRepository;
import com.facturacion.inventario.shared.error.CodigoError;

@ApplicationScoped
public class CategoriaService {

    private final CategoriaRepository repository;
    private final CategoriaResponseMapper mapper;

    @Inject
    public CategoriaService(CategoriaRepository repository, CategoriaResponseMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @WithTransaction
    public Uni<CategoriaResponse> crear(String ruc, @Valid CrearCategoriaRequest request) {
        Categoria categoria = new Categoria(UuidV7.generar(), ruc, request.getNombre(),
            convertirATipoCategoria(request.getTipo()), request.getDescripcion(), true, Instant.now());
        return repository.persist(categoria).map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<CategoriaResponse> actualizar(UUID id, @Valid ActualizarCategoriaRequest request) {
        Categoria categoria = new Categoria(id, null, request.getNombre(), convertirATipoCategoria(request.getTipo()),
            request.getDescripcion(), request.isActiva(), null);
        return repository.update(categoria)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.CATEGORIA_NO_ENCONTRADA, id))
            .map(mapper::toResponse);
    }

    @WithSession
    public Uni<CategoriaResponse> obtenerPorId(UUID id) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.CATEGORIA_NO_ENCONTRADA, id))
            .map(mapper::toResponse);
    }

    @WithSession
    public Uni<PaginadoResponse<CategoriaResponse>> listarPaginado(int page, int limit, FiltroCategorias filtro,
            List<Orden> orden) {
        return repository.findPaged(page, limit, filtro, orden)
            .map((ResultadoPagina<Categoria> resultadoPagina) -> {
                List<CategoriaResponse> items = resultadoPagina.items().stream()
                    .map(mapper::toResponse)
                    .collect(Collectors.toList());
                return PaginadoResponse.of(items, page, limit, resultadoPagina.total());
            });
    }

    static TipoCategoria convertirATipoCategoria(String texto) {
        try {
            return TipoCategoria.valueOf(texto);
        } catch (IllegalArgumentException excepcion) {
            throw new ErrorNegocioException(CodigoError.TIPO_CATEGORIA_INVALIDO, texto, Arrays.toString(TipoCategoria.values()));
        }
    }
}
