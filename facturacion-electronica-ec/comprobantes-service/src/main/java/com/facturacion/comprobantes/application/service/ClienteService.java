package com.facturacion.comprobantes.application.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.application.dto.ActualizarClienteRequest;
import com.facturacion.comprobantes.application.dto.ClienteResponse;
import com.facturacion.comprobantes.application.dto.CrearClienteRequest;
import com.facturacion.comprobantes.application.mapper.ClienteResponseMapper;
import com.facturacion.comprobantes.domain.model.entity.Cliente;
import com.facturacion.comprobantes.domain.model.enums.TipoIdentificacionSri;
import com.facturacion.comprobantes.domain.model.vo.FiltroClientes;
import com.facturacion.comprobantes.domain.repository.ClienteRepository;
import com.facturacion.comprobantes.domain.service.IdentificacionValidador;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Libreta de clientes de cada empresa. Todo es de una empresa: un cliente de otro RUC se trata como inexistente (404).
 * El tipo y el número de identificación se validan con las mismas reglas que al emitir (Tabla 6 del SRI).
 */
@ApplicationScoped
public class ClienteService {

    private static final String CAMPO_IDENTIFICACION = "identificacion";
    private static final String CAMPO_TIPO = "tipoIdentificacion";

    private final ClienteRepository repository;
    private final ClienteResponseMapper mapper;

    @Inject
    public ClienteService(ClienteRepository repository, ClienteResponseMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @WithTransaction
    public Uni<ClienteResponse> crear(String empresaRuc, CrearClienteRequest request) {
        String tipo = request.tipoIdentificacion().trim();
        String identificacion = request.identificacion().trim();
        validarIdentificacion(tipo, identificacion);
        return repository.findByEmpresaYIdentificacion(empresaRuc, identificacion)
            .onItem().transformToUni(existente -> {
                if (existente != null) {
                    return Uni.createFrom().failure(
                        new ConflictoException(CodigoError.CLIENTE_DUPLICADO, identificacion));
                }
                Instant ahora = Instant.now();
                Cliente cliente = new Cliente(UuidV7.generar(), empresaRuc, tipo, identificacion,
                    request.razonSocial().trim(), normalizar(request.correo()), normalizar(request.direccion()),
                    normalizar(request.telefono()), true, ahora, ahora);
                return repository.persist(cliente).map(mapper::toResponse);
            });
    }

    @WithTransaction
    public Uni<ClienteResponse> actualizar(String empresaRuc, UUID id, ActualizarClienteRequest request) {
        return obtenerDeEmpresa(empresaRuc, id).onItem().transformToUni(cliente -> {
            String tipo = request.tipoIdentificacion().trim();
            validarIdentificacion(tipo, cliente.getIdentificacion());
            cliente.actualizarDatos(tipo, request.razonSocial().trim(), normalizar(request.correo()),
                normalizar(request.direccion()), normalizar(request.telefono()), Instant.now());
            return repository.update(cliente).map(mapper::toResponse);
        });
    }

    @WithTransaction
    public Uni<ClienteResponse> cambiarEstado(String empresaRuc, UUID id, boolean activo) {
        return obtenerDeEmpresa(empresaRuc, id).onItem().transformToUni(cliente -> {
            cliente.cambiarEstado(activo, Instant.now());
            return repository.update(cliente).map(mapper::toResponse);
        });
    }

    @WithSession
    public Uni<ClienteResponse> obtenerPorId(String empresaRuc, UUID id) {
        return obtenerDeEmpresa(empresaRuc, id).map(mapper::toResponse);
    }

    @WithSession
    public Uni<PaginadoResponse<ClienteResponse>> listarPaginado(int page, int limit, FiltroClientes filtro,
            List<Orden> orden) {
        return repository.findPaged(page, limit, filtro, orden)
            .map((ResultadoPagina<Cliente> resultadoPagina) -> PaginadoResponse.of(
                resultadoPagina.items().stream().map(mapper::toResponse).collect(Collectors.toList()), page, limit,
                resultadoPagina.total()));
    }

    private Uni<Cliente> obtenerDeEmpresa(String empresaRuc, UUID id) {
        return repository.findById(id)
            .onItem().transform(cliente -> cliente != null && empresaRuc.equals(cliente.getEmpresaRuc()) ? cliente : null)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.CLIENTE_NO_ENCONTRADO, id));
    }

    private static void validarIdentificacion(String tipo, String identificacion) {
        if (TipoIdentificacionSri.buscarPorCodigo(tipo).isEmpty()) {
            throw new ErrorNegocioException(CodigoError.TIPO_IDENTIFICACION_NO_EXISTE, CAMPO_TIPO, tipo,
                Arrays.stream(TipoIdentificacionSri.values()).map(TipoIdentificacionSri::codigo).toList());
        }
        IdentificacionValidador.validar(tipo, identificacion, CAMPO_IDENTIFICACION);
    }

    /** Texto vacío o solo espacios = sin dato. */
    private static String normalizar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
