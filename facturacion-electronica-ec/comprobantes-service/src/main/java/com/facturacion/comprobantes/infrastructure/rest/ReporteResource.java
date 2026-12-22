package com.facturacion.comprobantes.infrastructure.rest;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.security.PermisoDeLectura;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.ComprobanteObservadoResponse;
import com.facturacion.comprobantes.application.dto.ImpuestoReporteResponse;
import com.facturacion.comprobantes.application.dto.ResumenResponse;
import com.facturacion.comprobantes.application.dto.RetencionReporteResponse;
import com.facturacion.comprobantes.application.dto.VentaClienteResponse;
import com.facturacion.comprobantes.application.dto.VentaEstablecimientoResponse;
import com.facturacion.comprobantes.application.dto.VentaFormaPagoResponse;
import com.facturacion.comprobantes.application.dto.VentaItemResponse;
import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.application.dto.VentaPeriodoResponse;
import com.facturacion.comprobantes.application.service.ReporteGestionService;
import com.facturacion.comprobantes.application.service.ReporteService;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Reportes de la empresa de la api-key. Solo cuentan los comprobantes que el SRI autorizó; los días son de Ecuador. Todos
 * los reportes que listan filas van paginados ({@code page} de base 0 y {@code limit} hasta 200, el orden de cada reporte
 * es fijo): la respuesta es siempre {@code {items, page, limit, total, totalPages}}; para exportar, el cliente pide las
 * páginas una tras otra y arma el archivo. Una api-key acotada a un establecimiento o punto de emisión solo ve los
 * suyos.
 */
@Path("/reportes")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Reportes", description = "Ventas (por período, netas, por cliente, producto, forma de pago y establecimiento), impuestos por tarifa, retenciones emitidas, comprobantes observados y el resumen del panel de inicio; todos paginados")
public class ReporteResource {

    /** Módulos de permisos de los reportes: cada familia se concede por separado (V35 de identidad). */
    public static final String MODULO_VENTAS = "reportes-ventas";
    public static final String MODULO_TRIBUTARIOS = "reportes-tributarios";

    /** Rango máximo de un reporte, en días (un año calendario con bisiesto). */
    static final int DIAS_MAXIMOS = 366;

    private final ReporteService service;
    private final ReporteGestionService gestion;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public ReporteResource(ReporteService service, ReporteGestionService gestion, TokenPrincipal tokenPrincipal) {
        this.service = service;
        this.gestion = gestion;
        this.tokenPrincipal = tokenPrincipal;
    }

    @GET
    @Path("/ventas")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas por día o mes",
        description = "Cantidad, subtotal, descuento e importe de lo autorizado, agrupado por `agrupar` (DIA o MES). Por defecto solo facturas; con `tipo` otro comprobante. `desde` y `hasta` (yyyy-MM-dd) son obligatorios, ambos incluidos, máximo 366 días. Paginado (`page`, `limit`).")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaPeriodoResponse>> reportarVentas(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("agrupar") @DefaultValue("DIA") AgrupacionReporte agrupar,
            @QueryParam("tipo") TipoComprobante tipo, @QueryParam("establecimiento") String establecimiento,
            @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return service.reportarVentas(filtro, agrupar, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/ventas-netas")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas netas por día o mes",
        description = "Facturas y notas de débito menos notas de crédito autorizadas, por `agrupar` (DIA o MES). `desde` y `hasta` obligatorios. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaNetaResponse>> reportarVentasNetas(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("agrupar") @DefaultValue("DIA") AgrupacionReporte agrupar,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, null, establecimiento, puntoEmision);
        return gestion.reportarVentasNetas(filtro, agrupar, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/ventas-por-cliente")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas por cliente",
        description = "Los compradores con más ventas autorizadas (facturas por defecto; con `tipo` otro comprobante), de mayor a menor importe. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaClienteResponse>> reportarVentasPorCliente(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("tipo") TipoComprobante tipo, @QueryParam("establecimiento") String establecimiento,
            @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return gestion.reportarVentasPorCliente(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/ventas-por-item")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas por producto o servicio",
        description = "Los productos y servicios más vendidos (por código principal de la línea): unidades y valor sin impuestos. Facturas por defecto. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaItemResponse>> reportarVentasPorItem(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("tipo") TipoComprobante tipo, @QueryParam("establecimiento") String establecimiento,
            @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return gestion.reportarVentasPorItem(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/ventas-por-forma-pago")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas por forma de pago",
        description = "Cuánto se cobró con cada forma de pago (Tabla 24 del SRI) en lo autorizado. Facturas por defecto. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaFormaPagoResponse>> reportarVentasPorFormaPago(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("tipo") TipoComprobante tipo, @QueryParam("establecimiento") String establecimiento,
            @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return gestion.reportarVentasPorFormaPago(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/ventas-por-establecimiento")
    @PermisoDeLectura(MODULO_VENTAS)
    @Operation(summary = "Ventas por establecimiento y punto de emisión",
        description = "Cantidad, subtotal e importe de lo autorizado por establecimiento y punto de emisión. Facturas por defecto. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<VentaEstablecimientoResponse>> reportarVentasPorEstablecimiento(@QueryParam("desde") LocalDate desde,
            @QueryParam("hasta") LocalDate hasta, @QueryParam("tipo") TipoComprobante tipo,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return gestion.reportarVentasPorEstablecimiento(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/observados")
    @PermisoDeLectura(MODULO_TRIBUTARIOS)
    @Operation(summary = "Comprobantes rechazados o sin autorizar",
        description = "Los comprobantes del período en NO_AUTORIZADO, FIRMA_FALLIDA o STOCK_INSUFICIENTE, con su motivo, el más reciente primero, para corregirlos o reemitirlos. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<ComprobanteObservadoResponse>> reportarObservados(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("tipo") TipoComprobante tipo, @QueryParam("establecimiento") String establecimiento,
            @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, tipo, establecimiento, puntoEmision);
        return gestion.reportarObservados(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/impuestos")
    @PermisoDeLectura(MODULO_TRIBUTARIOS)
    @Operation(summary = "Impuestos por tarifa",
        description = "Base imponible y valor por tipo de impuesto y tarifa (IVA, ICE, IRBPNR) de lo autorizado: facturas y notas de débito suman, notas de crédito restan. `desde` y `hasta` obligatorios. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<ImpuestoReporteResponse>> reportarImpuestos(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, null, establecimiento, puntoEmision);
        return service.reportarImpuestos(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/retenciones")
    @PermisoDeLectura(MODULO_TRIBUTARIOS)
    @Operation(summary = "Retenciones emitidas",
        description = "Lo retenido por tipo de impuesto y código de retención en los comprobantes de retención autorizados. `desde` y `hasta` obligatorios. Paginado.")
    @APIResponse(responseCode = "200", description = "Página del reporte")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<RetencionReporteResponse>> reportarRetenciones(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision,
            @Valid @BeanParam PaginaRequest pagina) {
        FiltroReporte filtro = armarFiltro(desde, hasta, null, establecimiento, puntoEmision);
        return service.reportarRetenciones(filtro, pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/resumen")
    @Operation(summary = "Resumen del panel de inicio",
        description = "Cuántos comprobantes hay por estado en el período (hoy por defecto, hora de Ecuador) y los totales: autorizados, rechazados, pendientes y anulados, más el importe autorizado. Es un solo objeto (no un listado), no se pagina.")
    @APIResponse(responseCode = "200", description = "Resumen")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<ResumenResponse> resumir(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision) {
        LocalDate hoy = FechasSri.obtenerHoy();
        LocalDate inicio = desde == null ? (hasta == null ? hoy : hasta) : desde;
        LocalDate fin = hasta == null ? (desde == null ? hoy : desde) : hasta;
        FiltroReporte filtro = armarFiltro(inicio, fin, null, establecimiento, puntoEmision);
        return service.resumir(filtro, inicio, fin);
    }

    private FiltroReporte armarFiltro(LocalDate desde, LocalDate hasta, TipoComprobante tipo, String establecimiento,
            String puntoEmision) {
        validarRango(desde, hasta);
        return ReporteService.armarFiltro(tokenPrincipal.getRuc(), desde, hasta,
            tokenPrincipal.getEstablecimiento() != null ? tokenPrincipal.getEstablecimiento() : establecimiento,
            tokenPrincipal.getPuntoEmision() != null ? tokenPrincipal.getPuntoEmision() : puntoEmision, tipo);
    }

    public static void validarRango(LocalDate desde, LocalDate hasta) {
        if (desde == null || hasta == null || hasta.isBefore(desde) || ChronoUnit.DAYS.between(desde, hasta) >= DIAS_MAXIMOS) {
            throw new ErrorNegocioException(CodigoError.REPORTE_RANGO_INVALIDO, desde, hasta, DIAS_MAXIMOS);
        }
    }

}
