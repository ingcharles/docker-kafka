package com.facturacion.inventario.application.service;

import java.time.Instant;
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
import com.facturacion.inventario.domain.model.vo.FiltroCategorias;
import com.facturacion.inventario.domain.repository.CategoriaRepository;
import com.facturacion.inventario.shared.error.CodigoError;

/**
 * Las categorías solo clasifican los ítems y se organizan como árbol ({@code categoriaPadreId}: Bebidas > Gaseosas).
 * No restringen ni cambian el comportamiento de un ítem: eso lo decide {@code Item.tipo}. El padre tiene que ser de
 * la misma empresa y no puede ser la propia categoría ni una de sus descendientes.
 */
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
        Categoria categoria = new Categoria(UuidV7.generar(), ruc, request.getNombre(), request.getCategoriaPadreId(),
            request.getDescripcion(), true, Instant.now());
        return validarPadre(ruc, null, request.getCategoriaPadreId())
            .chain(() -> repository.persist(categoria))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<CategoriaResponse> actualizar(UUID id, @Valid ActualizarCategoriaRequest request) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.CATEGORIA_NO_ENCONTRADA, id))
            .chain(existente -> validarPadre(existente.getRuc(), id, request.getCategoriaPadreId())
                .chain(() -> repository.update(new Categoria(id, existente.getRuc(), request.getNombre(),
                    request.getCategoriaPadreId(), request.getDescripcion(), request.isActiva(), null))))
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

    /**
     * El padre tiene que existir en la misma empresa (el de otra responde igual que uno inexistente) y no puede ser la
     * categoría misma ni colgar de ella. {@code id} es null al crear: una categoría nueva no tiene descendientes.
     */
    private Uni<Void> validarPadre(String ruc, UUID id, UUID padreId) {
        if (padreId == null) {
            return Uni.createFrom().voidItem();
        }
        if (padreId.equals(id)) {
            return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.CATEGORIA_PADRE_INVALIDA, padreId));
        }
        return repository.findById(padreId)
            .onItem().transform(padre -> padre != null && ruc != null && ruc.equals(padre.getRuc()) ? padre : null)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.CATEGORIA_NO_ENCONTRADA, padreId))
            .chain(padre -> id == null ? Uni.createFrom().voidItem() : verificarSinCiclo(id, padre));
    }

    /** Sube por los ancestros de {@code actual}: si aparece {@code id}, el nuevo padre es descendiente de la categoría. */
    private Uni<Void> verificarSinCiclo(UUID id, Categoria actual) {
        UUID superior = actual.getCategoriaPadreId();
        if (superior == null) {
            return Uni.createFrom().voidItem();
        }
        if (superior.equals(id)) {
            return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.CATEGORIA_PADRE_INVALIDA, actual.getId()));
        }
        return repository.findById(superior)
            .chain(ancestro -> ancestro == null ? Uni.createFrom().voidItem() : verificarSinCiclo(id, ancestro));
    }
}
