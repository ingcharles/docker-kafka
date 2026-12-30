package com.facturacion.firma.application.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.firma.application.dto.AparienciaResponse;
import com.facturacion.firma.application.dto.ConfiguracionEmpresaResponse;
import com.facturacion.firma.application.event.ConfiguracionEmpresaEventMessage;
import com.facturacion.firma.application.mapper.AparienciaResponseMapper;
import com.facturacion.firma.application.mapper.ConfiguracionEmpresaResponseMapper;
import com.facturacion.firma.domain.model.entity.ConfiguracionEmpresa;
import com.facturacion.firma.domain.model.entity.Empresa;
import com.facturacion.firma.domain.model.enums.ClaveConfiguracion;
import com.facturacion.firma.domain.port.EventoSaliente;
import com.facturacion.firma.domain.port.EventosSalientes;
import com.facturacion.firma.domain.repository.ConfiguracionEmpresaRepository;
import com.facturacion.firma.domain.repository.EmpresaRepository;
import com.facturacion.firma.shared.constant.ConstantesMensajeria;
import com.facturacion.firma.shared.error.FirmaError;

/**
 * Ajustes opcionales por empresa, guardados como pares clave/valor — ver la
 * migración V3 para el razonamiento de por qué esto es una tabla genérica
 * separada en vez de columnas nuevas en {@code Empresa} cada vez que hace
 * falta un ajuste más. Cada {@code establecer}/{@code eliminar} publica un
 * evento en el outbox (mismo patrón que {@code EmpresaService}) para que
 * otros servicios (hoy solo comprobantes-service, para {@code empresa.color1})
 * mantengan su propia réplica de solo lectura.
 */
@ApplicationScoped
public class ConfiguracionEmpresaService {

    private final EmpresaRepository empresaRepository;
    private final ConfiguracionEmpresaRepository configuracionRepository;
    private final ConfiguracionEmpresaResponseMapper mapper;
    private final AparienciaResponseMapper aparienciaMapper;
    private final EventosSalientes salientes;
    private final ObjectMapper objectMapper;

    @Inject
    public ConfiguracionEmpresaService(EmpresaRepository empresaRepository,
            ConfiguracionEmpresaRepository configuracionRepository, ConfiguracionEmpresaResponseMapper mapper,
            AparienciaResponseMapper aparienciaMapper, EventosSalientes salientes, ObjectMapper objectMapper) {
        this.empresaRepository = empresaRepository;
        this.configuracionRepository = configuracionRepository;
        this.mapper = mapper;
        this.aparienciaMapper = aparienciaMapper;
        this.salientes = salientes;
        this.objectMapper = objectMapper;
    }

    /** POST — crea la clave por primera vez; 409 si ya existía para esta empresa (ver {@link #actualizar} para cambiarla). */
    @WithTransaction
    public Uni<ConfiguracionEmpresaResponse> crear(UUID empresaId, String clave, String valor) {
        String valorFinal = normalizarValor(clave, valor);
        return empresaRepository.findById(empresaId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, empresaId))
            .onItem().transformToUni(empresa -> configuracionRepository.findByEmpresaIdAndClave(empresaId, clave)
                .onItem().transformToUni(existente -> {
                    if (existente != null) {
                        return Uni.createFrom().failure(new ConflictoException(
                            FirmaError.CONFIGURACION_DUPLICADA, clave, empresaId));
                    }
                    return guardarYPublicar(empresa, clave, valorFinal);
                }))
            .map(mapper::toResponse);
    }

    /** PATCH — cambia el valor de una clave que ya existe; 404 si todavía no se había creado (ver {@link #crear}). */
    @WithTransaction
    public Uni<ConfiguracionEmpresaResponse> actualizar(UUID empresaId, String clave, String valor) {
        String valorFinal = normalizarValor(clave, valor);
        return empresaRepository.findById(empresaId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, empresaId))
            .onItem().transformToUni(empresa -> configuracionRepository.findByEmpresaIdAndClave(empresaId, clave)
                .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.CONFIGURACION_NO_ENCONTRADA, clave, empresaId))
                .onItem().transformToUni(existente -> guardarYPublicar(empresa, clave, valorFinal)))
            .map(mapper::toResponse);
    }

    /** Los colores se validan y se guardan como #RRGGBB en mayúsculas; el resto de las claves son texto libre. */
    private static String normalizarValor(String clave, String valor) {
        if (ClaveConfiguracion.CLASE_COLOR.esCodigo(clave) && !ClaveConfiguracion.esCodigoDeColorValido(valor)) {
            throw new ErrorNegocioException(FirmaError.CLASE_COLOR_INVALIDA, clave, valor);
        }
        if (ClaveConfiguracion.ANCHO_TICKET.esCodigo(clave) && !ClaveConfiguracion.esAnchoValido(valor)) {
            throw new ErrorNegocioException(FirmaError.ANCHO_TICKET_INVALIDO, clave, valor);
        }
        if (!ClaveConfiguracion.esDeColor(clave)) {
            return valor;
        }
        if (!ClaveConfiguracion.esColorValido(valor)) {
            throw new ErrorNegocioException(FirmaError.COLOR_INVALIDO, clave, valor);
        }
        return ClaveConfiguracion.normalizarColor(valor);
    }

    private Uni<ConfiguracionEmpresa> guardarYPublicar(Empresa empresa, String clave, String valor) {
        return configuracionRepository.insertarOActualizar(empresa.getId(), clave, valor)
            .chain(guardado -> salientes
                .registrar(construirEventoOutbox(empresa, clave, valor,
                    ConstantesMensajeria.EVENT_TYPE_CONFIGURACION_EMPRESA_ESTABLECIDA))
                .replaceWith(guardado));
    }

    @WithSession
    public Uni<PaginadoResponse<ConfiguracionEmpresaResponse>> listar(UUID empresaId, int page, int limit, List<Orden> orden) {
        return configuracionRepository.findPagedByEmpresaId(page, limit, empresaId, orden)
            .map(pagina -> PaginadoResponse.of(
                pagina.items().stream().map(mapper::toResponse).collect(Collectors.toList()), page, limit, pagina.total()));
    }

    @WithSession
    public Uni<ConfiguracionEmpresaResponse> obtener(UUID empresaId, String clave) {
        return configuracionRepository.findByEmpresaIdAndClave(empresaId, clave)
            .onItem().ifNull().failWith(() ->
                new NoEncontradoException(FirmaError.CONFIGURACION_NO_ENCONTRADA, clave, empresaId))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<Void> eliminar(UUID empresaId, String clave) {
        return empresaRepository.findById(empresaId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, empresaId))
            .onItem().transformToUni(empresa -> configuracionRepository.deleteByEmpresaIdAndClave(empresaId, clave)
                .onItem().transformToUni(borrada -> Boolean.TRUE.equals(borrada)
                    ? salientes.registrar(construirEventoOutbox(empresa, clave, null,
                        ConstantesMensajeria.EVENT_TYPE_CONFIGURACION_EMPRESA_ELIMINADA)).replaceWithVoid()
                    : Uni.createFrom().failure(new NoEncontradoException(FirmaError.CONFIGURACION_NO_ENCONTRADA, clave, empresaId))));
    }

    /** El color de la interfaz y el logo de la empresa; {@code null} en el campo que no tenga. */
    @WithSession
    public Uni<AparienciaResponse> obtenerApariencia(String ruc) {
        return empresaRepository.findByRuc(ruc)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, ruc))
            .chain(empresa -> configuracionRepository
                .findByEmpresaIdAndClave(empresa.getId(), ClaveConfiguracion.CLASE_COLOR.clave())
            .map(ajuste -> aparienciaMapper.toResponse(empresa, ajuste == null ? null : ajuste.getValor())));
    }

    /**
     * Publica un ajuste que NO se guarda en configuracion_empresa porque ya vive en otra columna de la empresa (hoy: el
     * logo, ajuste "ride.logo"): los servicios consumidores lo reciben igual que cualquier otro ajuste.
     */
    public Uni<Void> publicarAjusteDerivado(Empresa empresa, String clave, String valor) {
        return salientes.registrar(construirEventoOutbox(empresa, clave, valor,
            ConstantesMensajeria.EVENT_TYPE_CONFIGURACION_EMPRESA_ESTABLECIDA));
    }

    /** Contraparte de {@link #publicarAjusteDerivado}: los consumidores borran el ajuste. */
    public Uni<Void> retirarAjusteDerivado(Empresa empresa, String clave) {
        return salientes.registrar(construirEventoOutbox(empresa, clave, null,
            ConstantesMensajeria.EVENT_TYPE_CONFIGURACION_EMPRESA_ELIMINADA));
    }

    private EventoSaliente construirEventoOutbox(Empresa empresa, String clave, String valor, String tipoEvento) {
        ConfiguracionEmpresaEventMessage mensaje = new ConfiguracionEmpresaEventMessage(
            UUID.randomUUID(), tipoEvento, empresa.getRuc(), clave, valor, Instant.now());
        return new EventoSaliente(empresa.getId(), tipoEvento, ConstantesMensajeria.CONFIGURACION_EMPRESA_EVENTS_TOPIC,
            SerializadorJson.serializarAJson(objectMapper, mensaje));
    }
}
