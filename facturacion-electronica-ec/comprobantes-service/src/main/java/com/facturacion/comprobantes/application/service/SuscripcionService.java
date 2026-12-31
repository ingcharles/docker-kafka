package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.CrearSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.PagoSuscripcionResponse;
import com.facturacion.comprobantes.application.dto.RegistrarPagoSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.SuscripcionResponse;
import com.facturacion.comprobantes.application.mapper.EmisorPlanesMapper;
import com.facturacion.comprobantes.application.mapper.FacturaDePlanMapper;
import com.facturacion.comprobantes.application.mapper.SuscripcionResponseMapper;
import com.facturacion.comprobantes.domain.model.entity.EstablecimientoLocal;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.ImpuestoSri;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;
import com.facturacion.comprobantes.domain.model.vo.Plan;
import com.facturacion.comprobantes.domain.repository.CatalogoSriRepository;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;
import com.facturacion.comprobantes.domain.repository.EstablecimientoLocalRepository;
import com.facturacion.comprobantes.domain.repository.PlanRepository;
import com.facturacion.comprobantes.domain.repository.SuscripcionRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Venta de planes prepago: contratación, pagos y anulación. Al cubrirse el total la suscripción se activa y la
 * empresa emisora configurada factura el plan por el mismo camino que cualquier factura (firma, SRI y correo).
 */
@ApplicationScoped
public class SuscripcionService {

    private static final Logger LOG = Logger.getLogger(SuscripcionService.class);
    /** Con la clave de idempotencia derivada de la suscripción, su factura no se emite dos veces. */
    private static final String PREFIJO_CLAVE_FACTURA = "plan-";

    private final SuscripcionRepository suscripciones;
    private final PlanRepository planes;
    private final EmisorPlanesRepository emisores;
    private final EstablecimientoLocalRepository establecimientos;
    private final CatalogoSriRepository catalogos;
    private final FacturadorPlanes facturador;
    private final SuscripcionResponseMapper mapper;
    private final EmisorPlanesMapper emisorMapper;
    private final FacturaDePlanMapper facturaMapper;

    @Inject
    public SuscripcionService(SuscripcionRepository suscripciones, PlanRepository planes, EmisorPlanesRepository emisores,
            EstablecimientoLocalRepository establecimientos, CatalogoSriRepository catalogos,
            FacturadorPlanes facturador, SuscripcionResponseMapper mapper, EmisorPlanesMapper emisorMapper,
            FacturaDePlanMapper facturaMapper) {
        this.suscripciones = suscripciones;
        this.planes = planes;
        this.emisores = emisores;
        this.establecimientos = establecimientos;
        this.catalogos = catalogos;
        this.facturador = facturador;
        this.mapper = mapper;
        this.emisorMapper = emisorMapper;
        this.facturaMapper = facturaMapper;
    }

    /**
     * Sin establecimiento la suscripción vale para toda la empresa; con él, ese establecimiento tiene que estar activo.
     * Queda pendiente de pago; un plan sin precio (cortesía) se activa de inmediato y no se factura.
     */
    @WithTransaction
    public Uni<SuscripcionResponse> crear(CrearSuscripcionRequest request, UUID usuarioId) {
        return planes.findByCodigo(request.planCodigo())
            .chain(plan -> plan == null || !plan.activo()
                ? Uni.createFrom().failure(new NoEncontradoException(CodigoError.PLAN_NO_ENCONTRADO, request.planCodigo()))
                : exigirEstablecimiento(request.ruc(), request.establecimiento())
                    .chain(() -> catalogos.cargar(FechasSri.obtenerHoy()))
                    .chain(vigentes -> construir(request, plan, vigentes, usuarioId)))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<SuscripcionResponse> registrarPago(UUID id, RegistrarPagoSuscripcionRequest request, UUID usuarioId) {
        return buscarParaModificar(id).chain(suscripcion -> {
            if (!EstadoSuscripcion.PENDIENTE_PAGO.equals(suscripcion.getEstado())) {
                return Uni.createFrom().failure(new ConflictoException(CodigoError.SUSCRIPCION_NO_ADMITE_PAGO,
                    suscripcion.getEstado()));
            }
            LocalDate hoy = FechasSri.obtenerHoy();
            PagoSuscripcion pago = new PagoSuscripcion(UuidV7.generar(), id, request.formaPago(), request.valor(),
                Objects.requireNonNullElse(request.valorRetenido(), BigDecimal.ZERO), request.referencia(),
                Objects.requireNonNullElse(request.pagadoEn(), hoy), usuarioId, Instant.now());
            if (pago.pagadoEn().isAfter(hoy)) {
                return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.PAGO_SUSCRIPCION_FECHA_FUTURA));
            }
            BigDecimal aporte = pago.calcularAporte();
            if (aporte.signum() <= 0 || aporte.compareTo(suscripcion.calcularSaldo()) > 0) {
                return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.PAGO_SUSCRIPCION_FUERA_DE_SALDO,
                    suscripcion.calcularSaldo()));
            }
            return catalogos.cargar(hoy).chain(vigentes -> {
                if (!vigentes.obtenerFormasPagoVigentes().contains(pago.formaPago())) {
                    return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.PAGO_FORMA_NO_VIGENTE, pago.formaPago()));
                }
                suscripcion.registrarPago(aporte, Instant.now());
                return suscripciones.persistPago(pago)
                    .chain(() -> suscripcion.calcularSaldo().signum() == 0
                        ? activarYFacturar(suscripcion, pago.formaPago(), usuarioId)
                        : suscripciones.update(suscripcion));
            });
        }).map(mapper::toResponse);
    }

    /** Deja de cubrir emisiones. Si ya se facturó, esa factura se anula aparte, ante el SRI. */
    @WithTransaction
    public Uni<SuscripcionResponse> anular(UUID id) {
        return buscarParaModificar(id).chain(suscripcion -> {
            if (EstadoSuscripcion.ANULADA.equals(suscripcion.getEstado())) {
                return Uni.createFrom().failure(new ConflictoException(CodigoError.SUSCRIPCION_YA_ANULADA));
            }
            suscripcion.anular(Instant.now());
            return suscripciones.update(suscripcion);
        }).map(mapper::toResponse);
    }

    @WithSession
    public Uni<PaginadoResponse<SuscripcionResponse>> listar(FiltroSuscripciones filtro, int page, int limit) {
        return suscripciones.findPaged(filtro, page, limit)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::toResponse).toList(), page, limit,
                pagina.total()));
    }

    @WithSession
    public Uni<List<PagoSuscripcionResponse>> listarPagos(UUID id) {
        return suscripciones.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.SUSCRIPCION_NO_ENCONTRADA, id))
            .chain(() -> suscripciones.findPagos(id))
            .map(pagos -> pagos.stream().map(mapper::toResponse).toList());
    }

    /** Lo que la empresa tiene contratado; quien está acotado a un establecimiento no ve lo de los demás. */
    @WithSession
    public Uni<List<SuscripcionResponse>> listarVigentes(String ruc, String establecimiento) {
        return suscripciones.findVigentes(ruc, FechasSri.obtenerHoy()).map(vigentes -> vigentes.stream()
            .filter(suscripcion -> establecimiento == null || suscripcion.getEstablecimiento() == null
                || establecimiento.equals(suscripcion.getEstablecimiento()))
            .map(mapper::toResponse)
            .toList());
    }

    /** Los códigos de los establecimientos activos de una empresa: a cuáles se les puede contratar un plan propio. */
    @WithSession
    public Uni<List<String>> listarEstablecimientos(String ruc) {
        return establecimientos.findActivosByRuc(ruc)
            .map(activos -> activos.stream().map(EstablecimientoLocal::getCodigo).toList());
    }

    @WithSession
    public Uni<EmpresaRequest> obtenerEmisor() {
        return emisores.find()
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.EMISOR_PLANES_NO_REGISTRADO))
            .map(emisorMapper::toEmpresaRequest);
    }

    @WithTransaction
    public Uni<EmpresaRequest> guardarEmisor(EmpresaRequest empresa, UUID usuarioId) {
        return emisores.guardar(emisorMapper.toDomain(empresa, usuarioId, Instant.now()))
            .map(emisorMapper::toEmpresaRequest);
    }

    private Uni<Void> exigirEstablecimiento(String ruc, String codigo) {
        if (codigo == null) {
            return Uni.createFrom().voidItem();
        }
        return establecimientos.findByRucAndCodigo(ruc, codigo).chain(establecimiento -> establecimiento == null
            || !establecimiento.isActivo()
                ? Uni.createFrom().failure(new ErrorNegocioException(CodigoError.ESTABLECIMIENTO_NO_REGISTRADO, codigo, ruc))
                : Uni.createFrom().voidItem());
    }

    private Uni<Suscripcion> construir(CrearSuscripcionRequest request, Plan plan, CatalogosSriAFecha vigentes,
            UUID usuarioId) {
        BigDecimal porcentajeIva = vigentes.obtenerTarifa(ImpuestoSri.IVA.codigo(), plan.ivaCodigoPorcentaje())
            .orElseThrow(() -> new ErrorNegocioException(CodigoError.PLAN_IVA_NO_VIGENTE, plan.codigo()));
        Instant ahora = Instant.now();
        Suscripcion suscripcion = new Suscripcion();
        suscripcion.setId(UuidV7.generar());
        suscripcion.setRuc(request.ruc());
        suscripcion.setEstablecimiento(request.establecimiento());
        suscripcion.setPlanCodigo(plan.codigo());
        suscripcion.setPlanDescripcion(plan.descripcion());
        suscripcion.setPeriodicidad(plan.periodicidad());
        suscripcion.setComprobantesIncluidos(plan.comprobantesIncluidos());
        suscripcion.setPrecio(plan.precio());
        suscripcion.setIvaCodigoPorcentaje(plan.ivaCodigoPorcentaje());
        suscripcion.setTotal(plan.calcularTotal(porcentajeIva));
        suscripcion.setCompradorRazonSocial(request.compradorRazonSocial());
        suscripcion.setCompradorDireccion(request.compradorDireccion());
        suscripcion.setCompradorCorreo(request.compradorCorreo());
        suscripcion.setCreadoPor(usuarioId);
        suscripcion.setCreadoEn(ahora);
        suscripcion.setActualizadoEn(ahora);
        if (suscripcion.getTotal().signum() > 0) {
            return suscripciones.persist(suscripcion);
        }
        return calcularInicio(suscripcion).chain(desde -> {
            suscripcion.activar(desde, ahora);
            return suscripciones.persist(suscripcion);
        });
    }

    private Uni<Suscripcion> activarYFacturar(Suscripcion suscripcion, String formaPago, UUID usuarioId) {
        return emisores.find()
            .onItem().ifNull().failWith(() -> new ConflictoException(CodigoError.EMISOR_PLANES_SIN_CONFIGURAR))
            .chain(emisor -> calcularInicio(suscripcion).chain(desde -> {
                suscripcion.activar(desde, Instant.now());
                return facturar(suscripcion, emisor, formaPago, usuarioId);
            }))
            .chain(facturaId -> {
                suscripcion.setFacturaId(facturaId);
                LogCodificado.info(LOG, CodigoLog.SUSCRIPCION_ACTIVADA,
                    "suscripcionId=" + suscripcion.getId() + ", comprobanteId=" + facturaId);
                return suscripciones.update(suscripcion);
            });
    }

    private Uni<UUID> facturar(Suscripcion suscripcion, EmisorPlanes emisor, String formaPago, UUID usuarioId) {
        return facturador.facturar(
                facturaMapper.toRequest(suscripcion, emisorMapper.toEmpresaRequest(emisor), formaPago),
                PREFIJO_CLAVE_FACTURA + suscripcion.getId(), usuarioId)
            .map(resultado -> resultado.comprobante().getId());
    }

    /** Una renovación anticipada empieza cuando termina la que aún tiene cupo; si no queda cupo, hoy. */
    private Uni<LocalDate> calcularInicio(Suscripcion nueva) {
        LocalDate hoy = FechasSri.obtenerHoy();
        return suscripciones.findVigentes(nueva.getRuc(), hoy).map(vigentes -> vigentes.stream()
            .filter(otra -> Objects.equals(otra.getEstablecimiento(), nueva.getEstablecimiento()) && otra.tieneCupo())
            .map(Suscripcion::getVigenteHasta)
            .max(LocalDate::compareTo)
            .map(hasta -> hasta.plusDays(1))
            .orElse(hoy));
    }

    private Uni<Suscripcion> buscarParaModificar(UUID id) {
        return suscripciones.findParaModificar(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.SUSCRIPCION_NO_ENCONTRADA, id));
    }
}
