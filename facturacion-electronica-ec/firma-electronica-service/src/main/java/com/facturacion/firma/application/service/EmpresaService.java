package com.facturacion.firma.application.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.validation.Valid;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.firma.application.dto.ActualizarEmpresaRequest;
import com.facturacion.firma.application.dto.CrearEmpresaRequest;
import com.facturacion.firma.application.dto.EmpresaResponse;
import com.facturacion.firma.application.event.EmpresaEventMessage;
import com.facturacion.firma.application.event.EstablecimientoPuntoEmisionEventMessage;
import com.facturacion.firma.application.mapper.EmpresaResponseMapper;
import com.facturacion.firma.domain.model.entity.Empresa;
import com.facturacion.firma.domain.model.entity.Establecimiento;
import com.facturacion.firma.domain.model.entity.PuntoEmision;
import com.facturacion.firma.domain.model.enums.AmbienteSri;
import com.facturacion.firma.domain.port.EventoSaliente;
import com.facturacion.firma.domain.port.EventosSalientes;
import com.facturacion.firma.domain.repository.EmpresaRepository;
import com.facturacion.firma.domain.repository.EstablecimientoRepository;
import com.facturacion.firma.domain.repository.PuntoEmisionRepository;
import com.facturacion.firma.shared.constant.ConstantesMensajeria;
import com.facturacion.firma.shared.error.FirmaError;
import com.facturacion.firma.shared.exception.RucDuplicadoException;

@ApplicationScoped
public class EmpresaService {

    private final EmpresaRepository repository;
    private final EstablecimientoRepository establecimientoRepository;
    private final PuntoEmisionRepository puntoEmisionRepository;
    private final EmpresaResponseMapper mapper;
    private final EventosSalientes salientes;
    private final ObjectMapper objectMapper;

    @Inject
    public EmpresaService(EmpresaRepository repository, EstablecimientoRepository establecimientoRepository,
            PuntoEmisionRepository puntoEmisionRepository, EmpresaResponseMapper mapper,
            EventosSalientes salientes, ObjectMapper objectMapper) {
        this.repository = repository;
        this.establecimientoRepository = establecimientoRepository;
        this.puntoEmisionRepository = puntoEmisionRepository;
        this.mapper = mapper;
        this.salientes = salientes;
        this.objectMapper = objectMapper;
    }

    /**
     * Crea la empresa y, en la misma transacción, su establecimiento y punto
     * de emisión por defecto (código = {@code establecimientoDefecto}/
     * {@code puntoEmisionDefecto}, tipo MATRIZ) — así ninguna empresa nueva
     * necesita un paso manual aparte para poder emitir. Dos eventos más
     * quedan listos en el outbox junto con {@code EmpresaRegistrada}: tres
     * filas en vez de una.
     */
    /**
     * @param usuarioCreadorId quien la crea (de {@code TokenPrincipal}: el token del
     *                         super administrador — ver {@code EmpresaResource.crear}).
     *                         Viaja en el evento {@code EmpresaRegistrada} para que
     *                         identidad-service lo registre automáticamente como
     *                         {@code ADMIN} de esta empresa — sin esto, una empresa
     *                         recién creada por sesión (sin api-key todavía, porque
     *                         no puede haber una para un ruc que no existía) quedaría
     *                         sin ningún usuario asociado y sin forma de conseguir una.
     */
    @WithTransaction
    public Uni<EmpresaResponse> crearEmpresa(@Valid CrearEmpresaRequest request, UUID usuarioCreadorId) {
        return repository.existsByRuc(request.getRuc())
            .onItem().transformToUni(existe -> {
                if (Boolean.TRUE.equals(existe)) {
                    return Uni.createFrom().failure(new RucDuplicadoException(request.getRuc()));
                }
                Instant ahora = Instant.now();
                Empresa empresa = new Empresa(
                    UUID.randomUUID(),
                    request.getRuc(),
                    request.getRazonSocial(),
                    request.getNombreComercial(),
                    request.getDireccionMatriz(),
                    request.isObligadoContabilidad(),
                    request.isContribuyenteEspecial(),
                    request.getNumeroContribuyenteEspecial(),
                    request.isEsGranContribuyente(),
                    request.getNumeroResolucionGranContribuyente(),
                    convertirAAmbiente(request.getAmbiente()),
                    request.getEstablecimientoDefecto(),
                    request.getPuntoEmisionDefecto(),
                    true,
                    ahora,
                    ahora);
                empresa.setAgenteRetencion(request.getAgenteRetencion());
                empresa.setRegimenRimpe(request.getRegimenRimpe());
                return repository.persist(empresa)
                    .chain(guardado -> salientes
                        .registrar(construirEventoOutbox(guardado, ConstantesMensajeria.EVENT_TYPE_EMPRESA_REGISTRADA,
                            usuarioCreadorId))
                        .replaceWith(guardado))
                    .chain(this::crearEstablecimientoYPuntoEmisionPorDefecto)
                    .map(mapper::toResponse);
            });
    }

    /**
     * Establecimiento MATRIZ + punto de emisión, ambos con el código por
     * defecto de la empresa — ver {@link EstablecimientoService}/
     * {@link PuntoEmisionService} para el CRUD completo de sucursales y
     * puntos adicionales, que este método no reemplaza.
     */
    private Uni<Empresa> crearEstablecimientoYPuntoEmisionPorDefecto(Empresa empresa) {
        Instant ahora = Instant.now();
        Establecimiento establecimiento = new Establecimiento(UuidV7.generar(), empresa.getId(),
            empresa.getEstablecimientoDefecto(), empresa.getDireccionMatriz(), "MATRIZ", true, ahora, ahora);
        return establecimientoRepository.persist(establecimiento)
            .chain(establecimientoGuardado -> salientes
                .registrar(construirEventoEstablecimientoOutbox(empresa.getRuc(), establecimientoGuardado,
                    ConstantesMensajeria.EVENT_TYPE_ESTABLECIMIENTO_REGISTRADO))
                .replaceWith(establecimientoGuardado))
            .chain(establecimientoGuardado -> {
                PuntoEmision puntoEmision = new PuntoEmision(UuidV7.generar(), establecimientoGuardado.getId(),
                    empresa.getPuntoEmisionDefecto(), null, true, ahora, ahora);
                return puntoEmisionRepository.persist(puntoEmision)
                    .chain(puntoEmisionGuardado -> salientes
                        .registrar(construirEventoPuntoEmisionOutbox(empresa.getRuc(), establecimientoGuardado,
                            puntoEmisionGuardado, ConstantesMensajeria.EVENT_TYPE_PUNTO_EMISION_REGISTRADO))
                        .replaceWithVoid());
            })
            .replaceWith(empresa);
    }

    private EventoSaliente construirEventoEstablecimientoOutbox(String ruc, Establecimiento establecimiento,
            String tipoEvento) {
        EstablecimientoPuntoEmisionEventMessage mensaje = new EstablecimientoPuntoEmisionEventMessage(
            UUID.randomUUID(), tipoEvento, ruc, establecimiento.getCodigo(), establecimiento.getDireccion(),
            establecimiento.getTipo(), null, null, establecimiento.isActivo(), Instant.now());
        return new EventoSaliente(establecimiento.getId(), tipoEvento,
            ConstantesMensajeria.ESTABLECIMIENTO_PUNTO_EMISION_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    private EventoSaliente construirEventoPuntoEmisionOutbox(String ruc, Establecimiento establecimiento,
            PuntoEmision puntoEmision, String tipoEvento) {
        EstablecimientoPuntoEmisionEventMessage mensaje = new EstablecimientoPuntoEmisionEventMessage(
            UUID.randomUUID(), tipoEvento, ruc, establecimiento.getCodigo(), null, null, puntoEmision.getCodigo(),
            puntoEmision.getDescripcion(), puntoEmision.isActivo(), Instant.now());
        return new EventoSaliente(puntoEmision.getId(), tipoEvento,
            ConstantesMensajeria.ESTABLECIMIENTO_PUNTO_EMISION_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    @WithTransaction
    public Uni<EmpresaResponse> actualizarEmpresa(UUID id, @Valid ActualizarEmpresaRequest request) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, id))
            .onItem().transformToUni(existente -> {
                existente.setRazonSocial(request.getRazonSocial());
                existente.setNombreComercial(request.getNombreComercial());
                existente.setDireccionMatriz(request.getDireccionMatriz());
                existente.setObligadoContabilidad(request.isObligadoContabilidad());
                existente.setContribuyenteEspecial(request.isContribuyenteEspecial());
                existente.setNumeroContribuyenteEspecial(request.getNumeroContribuyenteEspecial());
                existente.setEsGranContribuyente(request.isEsGranContribuyente());
                existente.setNumeroResolucionGranContribuyente(request.getNumeroResolucionGranContribuyente());
                existente.setAgenteRetencion(request.getAgenteRetencion());
                existente.setRegimenRimpe(request.getRegimenRimpe());
                existente.setAmbiente(convertirAAmbiente(request.getAmbiente()));
                if (request.getEstablecimientoDefecto() != null) {
                    existente.setEstablecimientoDefecto(request.getEstablecimientoDefecto());
                }
                if (request.getPuntoEmisionDefecto() != null) {
                    existente.setPuntoEmisionDefecto(request.getPuntoEmisionDefecto());
                }
                existente.setActivo(request.isActivo());
                return repository.update(existente)
                    .chain(actualizado -> salientes
                        .registrar(construirEventoOutbox(actualizado, ConstantesMensajeria.EVENT_TYPE_EMPRESA_ACTUALIZADA,
                            null))
                        .replaceWith(actualizado))
                    .map(mapper::toResponse);
            });
    }

    @WithSession
    public Uni<EmpresaResponse> obtenerPorId(UUID id) {
        return repository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, id))
            .map(mapper::toResponse);
    }

    /**
     * Las empresas visibles para una api-key: solo la suya (una api-key es de un RUC). Antes devolvía todas las
     * empresas registradas, de cualquier cliente.
     */
    @WithSession
    public Uni<PaginadoResponse<EmpresaResponse>> listarDeLaEmpresa(String ruc, int page, int limit) {
        return repository.findByRuc(ruc)
            .map(empresa -> {
                List<EmpresaResponse> items = empresa == null || page > 0
                    ? List.<EmpresaResponse>of() : List.of(mapper.toResponse(empresa));
                return PaginadoResponse.of(items, page, limit, empresa == null ? 0 : 1);
            });
    }

    /** Todas las empresas registradas en la plataforma: solo la ve el super administrador, que es quien las da de alta. */
    @WithSession
    public Uni<PaginadoResponse<EmpresaResponse>> listarRegistradas(int page, int limit) {
        return repository.findPaged(page, limit)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::toResponse).toList(), page, limit, pagina.total()));
    }

    private EventoSaliente construirEventoOutbox(Empresa empresa, String tipoEvento, UUID usuarioCreadorId) {
        EmpresaEventMessage mensaje = new EmpresaEventMessage(
            UUID.randomUUID(),
            empresa.getId(),
            tipoEvento,
            empresa.getRuc(),
            empresa.getRazonSocial(),
            empresa.getNombreComercial(),
            empresa.getDireccionMatriz(),
            empresa.isObligadoContabilidad(),
            empresa.isContribuyenteEspecial(),
            empresa.getNumeroContribuyenteEspecial(),
            empresa.isEsGranContribuyente(),
            empresa.getNumeroResolucionGranContribuyente(),
            empresa.getAmbiente().name(),
            empresa.getEstablecimientoDefecto(),
            empresa.getPuntoEmisionDefecto(),
            empresa.isActivo(),
            usuarioCreadorId,
            Instant.now());
        return new EventoSaliente(empresa.getId(), tipoEvento,
            ConstantesMensajeria.EMPRESA_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    static AmbienteSri convertirAAmbiente(String texto) {
        try {
            return AmbienteSri.valueOf(texto);
        } catch (IllegalArgumentException excepcion) {
            throw new ErrorNegocioException(FirmaError.AMBIENTE_INVALIDO, texto, Arrays.toString(AmbienteSri.values()));
        }
    }
}
