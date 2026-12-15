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
import com.facturacion.inventario.application.dto.ActualizarBodegaRequest;
import com.facturacion.inventario.application.dto.BodegaResponse;
import com.facturacion.inventario.application.dto.CrearBodegaRequest;
import com.facturacion.inventario.application.mapper.BodegaResponseMapper;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.vo.FiltroBodegas;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.shared.constant.ConstantesBodega;
import com.facturacion.inventario.shared.error.CodigoError;

/**
 * Bodegas de una empresa. Cada empresa tiene siempre una principal: la primera que se crea lo es, y la que se usa cuando
 * un movimiento no indica bodega. Una empresa que todavía no tiene ninguna recibe la suya al primer movimiento
 * ({@link #resolver}); así ni la emisión ni el kárdex dependen de que alguien la haya creado a mano.
 */
@ApplicationScoped
public class BodegaService {

    private final BodegaRepository repository;
    private final BodegaResponseMapper mapper;

    @Inject
    public BodegaService(BodegaRepository repository, BodegaResponseMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @WithTransaction
    public Uni<BodegaResponse> crear(String ruc, @Valid CrearBodegaRequest request) {
        String codigo = request.getCodigo().trim();
        return repository.existePorRucYCodigo(ruc, codigo)
            .chain(existe -> existe
                ? Uni.createFrom().<Bodega>failure(new ErrorNegocioException(CodigoError.BODEGA_CODIGO_DUPLICADO, codigo))
                : repository.findPrincipalByRuc(ruc).chain(principal -> {
                    Instant ahora = Instant.now();
                    return repository.persist(new Bodega(UuidV7.generar(), ruc, codigo, request.getNombre().trim(),
                        limpiar(request.getDireccion()), principal == null, true, ahora, ahora));
                }))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<BodegaResponse> actualizar(UUID id, @Valid ActualizarBodegaRequest request) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.BODEGA_NO_ENCONTRADA, id))
            .chain(actual -> {
                boolean seraPrincipal = actual.isEsPrincipal() || request.isEsPrincipal();
                if (!request.isActiva() && seraPrincipal) {
                    return Uni.createFrom().<Bodega>failure(
                        new ErrorNegocioException(CodigoError.BODEGA_PRINCIPAL_NO_SE_DESACTIVA));
                }
                Bodega cambios = new Bodega(id, actual.getRuc(), actual.getCodigo(), request.getNombre().trim(),
                    limpiar(request.getDireccion()), seraPrincipal, request.isActiva(), actual.getCreadoEn(), Instant.now());
                Uni<Integer> quitarOtras = request.isEsPrincipal() && !actual.isEsPrincipal()
                    ? repository.quitarPrincipalExcepto(actual.getRuc(), id)
                    : Uni.createFrom().item(0);
                return quitarOtras.chain(ignorado -> repository.update(cambios));
            })
            .map(mapper::toResponse);
    }

    @WithSession
    public Uni<BodegaResponse> obtenerPorId(UUID id) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.BODEGA_NO_ENCONTRADA, id))
            .map(mapper::toResponse);
    }

    @WithSession
    public Uni<PaginadoResponse<BodegaResponse>> listarPaginado(int page, int limit, FiltroBodegas filtro,
            List<Orden> orden) {
        return repository.findPaged(page, limit, filtro, orden)
            .map((ResultadoPagina<Bodega> resultadoPagina) -> {
                List<BodegaResponse> items = resultadoPagina.items().stream().map(mapper::toResponse)
                    .collect(Collectors.toList());
                return PaginadoResponse.of(items, page, limit, resultadoPagina.total());
            });
    }

    /**
     * La bodega de un movimiento: la indicada (que debe ser de la empresa y estar activa) o, si no se indica, la principal.
     * No abre su propia transacción: la usan servicios que ya tienen una.
     */
    public Uni<Bodega> resolver(String ruc, UUID bodegaId) {
        if (bodegaId == null) {
            return obtenerOCrearPrincipal(ruc);
        }
        return repository.findById(bodegaId)
            .onItem().transform(bodega -> bodega != null && ruc != null && ruc.equals(bodega.getRuc()) ? bodega : null)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.BODEGA_NO_ENCONTRADA, bodegaId))
            .onItem().transform(bodega -> {
                if (!bodega.isActiva()) {
                    throw new ErrorNegocioException(CodigoError.BODEGA_INACTIVA, bodega.getCodigo());
                }
                return bodega;
            });
    }

    private Uni<Bodega> obtenerOCrearPrincipal(String ruc) {
        return repository.findPrincipalByRuc(ruc).chain(principal -> {
            if (principal != null) {
                return Uni.createFrom().item(principal);
            }
            Instant ahora = Instant.now();
            return repository.persist(new Bodega(UuidV7.generar(), ruc, ConstantesBodega.CODIGO_PRINCIPAL,
                ConstantesBodega.NOMBRE_PRINCIPAL, null, true, true, ahora, ahora));
        });
    }

    private static String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
