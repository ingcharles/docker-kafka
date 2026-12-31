package com.facturacion.comprobantes.infrastructure.rest;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.Parameter;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermisoDeModulo;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.commons.time.RangoFechas;
import com.facturacion.comprobantes.application.dto.AnularComprobanteRequest;
import com.facturacion.comprobantes.application.dto.ComprobanteResponse;
import com.facturacion.comprobantes.application.dto.CondicionAnulacionResponse;
import com.facturacion.comprobantes.application.dto.CrearFacturaRequest;
import com.facturacion.comprobantes.application.dto.CrearGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.CrearLiquidacionCompraRequest;
import com.facturacion.comprobantes.application.dto.CrearNotaCreditoRequest;
import com.facturacion.comprobantes.application.dto.CrearNotaDebitoRequest;
import com.facturacion.comprobantes.application.dto.CrearRetencionRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.ResultadoEmision;
import com.facturacion.comprobantes.application.service.AnulacionComprobanteService;
import com.facturacion.comprobantes.application.service.ComprobanteConsultaService;
import com.facturacion.comprobantes.application.service.ComprobanteService;
import com.facturacion.comprobantes.application.service.ReenvioNotificacionService;
import com.facturacion.comprobantes.application.service.TicketService;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.FormatoTicket;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;
import com.facturacion.comprobantes.domain.model.vo.FiltroComprobantes;
import com.facturacion.comprobantes.shared.constant.ConstantesApi;

/**
 * Superficie de observabilidad y de creación:
 * nada aquí modifica el estado de un comprobante una vez creado: eso
 * siempre ocurre vía los comandos que manda facturacion-orchestrator-service
 * por Kafka. Cada creación valida que el {@code ruc} de la empresa coincida
 * con el de la api-key usada (ver ApiKeyAuthFilter) — una key solo puede
 * emitir para el ruc al que está asociada.
 */
@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Comprobantes", description = "Comprobantes electrónicos — Factura, Nota de Crédito, Nota de Débito, Guía de Remisión, Retención y Liquidación de Compra")
@PermisoDeModulo("emision-comprobantes")
public class ComprobanteResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("creadoEn", "fechaEmision", "importeTotal", "estado", "tipoComprobante",
        "secuencial", "compradorRazonSocial");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("creadoEn", false);

    /** Parte de la cabecera Content-Disposition del ticket: nombre del archivo con la clave de acceso y la extensión. */
    private static final String NOMBRE_ARCHIVO = "; filename=\"ticket-%s%s\"";

    /** Cabecera con el ancho (mm) con que salió el ticket: con él se ajusta la página al imprimir. */
    private static final String CABECERA_ANCHO_TICKET = "Ancho-Ticket-Mm";

    private static final String DESCRIPCION_CLAVE = "Clave única por comprobante (8 a 128 caracteres: letras, números y . _ : -). "
        + "Si reintentas la petición con la misma clave y el mismo cuerpo, recibes el comprobante ya creado (cabecera "
        + "Idempotency-Replayed: true) en vez de uno nuevo; con otro cuerpo, 422.";

    private final ComprobanteService comprobanteService;
    private final ComprobanteConsultaService consultaService;
    private final ReenvioNotificacionService reenvioService;
    private final AnulacionComprobanteService anulacionService;
    private final TicketService ticketService;
    private final TokenPrincipal tokenPrincipal;
    private final LimitadorDeUso limitador;

    @Inject
    public ComprobanteResource(ComprobanteService comprobanteService, ComprobanteConsultaService consultaService,
            ReenvioNotificacionService reenvioService, AnulacionComprobanteService anulacionService,
            TicketService ticketService, TokenPrincipal tokenPrincipal, LimitadorDeUso limitador) {
        this.comprobanteService = comprobanteService;
        this.consultaService = consultaService;
        this.reenvioService = reenvioService;
        this.anulacionService = anulacionService;
        this.ticketService = ticketService;
        this.tokenPrincipal = tokenPrincipal;
        this.limitador = limitador;
    }

    /**
     * Valida ruc (como antes) y, si la api-key viene acotada a un
     * establecimiento/punto de emisión específico (ver
     * {@code identidad-service.ApiKeyService.crear}), que el request coincida
     * exactamente — una api-key sin esa restricción (el caso normal,
     * {@code tokenPrincipal.getEstablecimiento() == null}) no se ve afectada.
     */
    private void validarAlcance(EmpresaRequest empresa) {
        tokenPrincipal.exigirEscritura();
        tokenPrincipal.exigirAlcance(empresa.getRuc(), empresa.getEstablecimiento(), empresa.getPuntoEmision());
    }

    /** 429 si el usuario de la api-key superó su límite de la operación. */
    private Uni<Void> exigirLimite(OperacionLimitada operacion) {
        return limitador.exigir(operacion, tokenPrincipal.getUsuarioId(), tokenPrincipal.getRuc());
    }

    /**
     * Arma el 201 de una emisión con su {@code Location}. Si es la respuesta de una solicitud anterior con la misma clave de
     * idempotencia, agrega la cabecera {@code Idempotency-Replayed: true}.
     */
    private Response armarRespuestaCreacion(ResultadoEmision resultado, UriInfo uriInfo) {
        URI location = uriInfo.getBaseUriBuilder().path("comprobantes").path(resultado.comprobante().getId().toString())
            .build();
        Response respuesta = Respuestas.creado(location, resultado.comprobante());
        return resultado.repetida()
            ? Response.fromResponse(respuesta).header(ConstantesApi.HEADER_EMISION_REPETIDA, Boolean.TRUE).build()
            : respuesta;
    }

    @POST
    @Path("/facturas")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una factura", description = "Genera la clave de acceso y el XML sin firmar, y publica ComprobanteCreado — arranca la saga.")
    @APIResponse(responseCode = "201", description = "Factura creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearFactura(@NotNull @Valid CrearFacturaRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearFactura(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @POST
    @Path("/notas-credito")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una nota de crédito", description = "Modifica (total o parcialmente) un comprobante ya emitido.")
    @APIResponse(responseCode = "201", description = "Nota de crédito creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearNotaCredito(@NotNull @Valid CrearNotaCreditoRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearNotaCredito(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @POST
    @Path("/notas-debito")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una nota de débito", description = "Cobra un valor adicional sobre un comprobante ya emitido (intereses, mora, etc.).")
    @APIResponse(responseCode = "201", description = "Nota de débito creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearNotaDebito(@NotNull @Valid CrearNotaDebitoRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearNotaDebito(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @POST
    @Path("/guias-remision")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una guía de remisión", description = "Traslada bienes a uno o más destinatarios — no es una venta, no lleva comprador ni valores.")
    @APIResponse(responseCode = "201", description = "Guía de remisión creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearGuiaRemision(@NotNull @Valid CrearGuiaRemisionRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearGuiaRemision(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @POST
    @Path("/retenciones")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear un comprobante de retención", description = "Certifica la retención de IVA/renta aplicada sobre uno o más documentos sustento.")
    @APIResponse(responseCode = "201", description = "Retención creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearRetencion(@NotNull @Valid CrearRetencionRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearRetencion(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @POST
    @Path("/liquidaciones-compra")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una liquidación de compra", description = "El propio comprador emite el comprobante en nombre del proveedor, cuando este no puede emitir el suyo.")
    @APIResponse(responseCode = "201", description = "Liquidación de compra creada en estado BORRADOR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "400", description = "Solicitud inválida")
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc de la empresa")
    public Uni<Response> crearLiquidacionCompra(@NotNull @Valid CrearLiquidacionCompraRequest request,
            @HeaderParam(ConstantesApi.HEADER_CLAVE_IDEMPOTENCIA) @Parameter(description = DESCRIPCION_CLAVE) String claveIdempotencia,
            @Context UriInfo uriInfo) {
        validarAlcance(request.getEmpresa());
        UUID usuarioId = tokenPrincipal.getUsuarioId(); // se toma antes de la cadena asíncrona
        return exigirLimite(OperacionLimitada.EMISION)
            .chain(() -> comprobanteService.crearLiquidacionCompra(request, claveIdempotencia, usuarioId))
            .map(resultado -> armarRespuestaCreacion(resultado, uriInfo));
    }

    @GET
    @Path("/comprobantes/{id}")
    @Operation(summary = "Obtener un comprobante por id")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado")
    public Uni<ComprobanteResponse> obtenerPorId(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id) {
        return consultaService.obtenerPorId(id, tokenPrincipal.getRuc());
    }

    @GET
    @Path("/comprobantes")
    @Operation(summary = "Listar comprobantes",
        description = "Paginado (`page`, `limit`) y ordenable (`sort=campo,asc|desc`; campos: fechaEmision, importeTotal, estado, tipoComprobante, secuencial, compradorRazonSocial). "
            + "Filtros opcionales: estado, tipo, desde y hasta (fecha de emisión, yyyy-MM-dd, ambas incluidas), numero (parte de 001-001-000000123), "
            + "identificacionComprador (empieza con), q (comprador, clave de acceso o autorización), establecimiento y puntoEmision. "
            + "Una api-key acotada a un establecimiento o punto de emisión solo ve los suyos.")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<ComprobanteResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("estado") EstadoComprobante estado, @QueryParam("tipo") TipoComprobante tipo,
            @QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("numero") String numero,
            @QueryParam("identificacionComprador") String identificacionComprador, @QueryParam("q") String texto,
            @QueryParam("establecimiento") String establecimiento, @QueryParam("puntoEmision") String puntoEmision,
            @QueryParam("empresaRuc") String empresaRuc) {
        // El listado es siempre de la empresa de la api-key; pedir el de otro RUC es un error, no un resultado vacío.
        if (empresaRuc != null) {
            tokenPrincipal.exigirEmpresa(empresaRuc);
        }
        RangoFechas.exigirOrdenado(desde, hasta);
        FiltroComprobantes filtro = new FiltroComprobantes(tokenPrincipal.getRuc(), estado, tipo,
            desde == null ? null : FechasSri.obtenerInicioDelDia(desde),
            hasta == null ? null : FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), numero, identificacionComprador, texto,
            tokenPrincipal.getEstablecimiento() != null ? tokenPrincipal.getEstablecimiento() : establecimiento,
            tokenPrincipal.getPuntoEmision() != null ? tokenPrincipal.getPuntoEmision() : puntoEmision);
        List<Orden> orden = paginaRequest.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO);
        return consultaService.listarPaginado(paginaRequest.getPage(), paginaRequest.getLimit(), filtro, orden);
    }

    @GET
    @Path("/comprobantes/{id}/xml")
    @Produces(MediaType.APPLICATION_XML)
    @Operation(summary = "Descargar el XML del comprobante en una etapa específica",
        description = "tipo=generado (sin firmar, siempre existe), firmado (tras firma-electronica-service) o autorizado (tras el SRI) — 404 si esa etapa todavía no ocurrió.")
    @APIResponse(responseCode = "200", description = "El XML de esa etapa")
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado, o esa etapa todavía no ocurrió")
    public Uni<Response> obtenerXml(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id,
            @Parameter(description = "generado | firmado | autorizado")
            @QueryParam("tipo") @DefaultValue("generado") String tipo) {
        return consultaService.obtenerDominioPorId(id, tokenPrincipal.getRuc()).map((Comprobante comprobante) -> {
            String xml = switch (tipo) {
                case "firmado" -> comprobante.getXmlFirmado();
                case "autorizado" -> comprobante.getXmlAutorizado();
                default -> comprobante.getXmlGenerado();
            };
            if (xml == null) {
                return Response.status(Response.Status.NOT_FOUND).build();
            }
            return Response.ok(xml.getBytes(StandardCharsets.UTF_8)).build();
        });
    }

    @GET
    @Path("/comprobantes/{id}/ride")
    @Produces("application/pdf")
    @Operation(summary = "Descargar el RIDE (representación impresa) en PDF",
        description = "Solo existe una vez que el comprobante está AUTORIZADO.")
    @APIResponse(responseCode = "200", description = "El RIDE en PDF")
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado, o todavía no está autorizado")
    public Uni<Response> obtenerRide(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id) {
        return consultaService.obtenerDominioPorId(id, tokenPrincipal.getRuc()).map((Comprobante comprobante) -> {
            if (comprobante.getRidePdf() == null) {
                return Response.status(Response.Status.NOT_FOUND).build();
            }
            return Response.ok(comprobante.getRidePdf())
                .header("Content-Disposition", "inline; filename=\"" + comprobante.getClaveAcceso() + ".pdf\"")
                .build();
        });
    }

    @GET
    @Path("/comprobantes/{id}/ticket")
    @Produces({FormatoTicket.TIPO_TEXTO, FormatoTicket.TIPO_ESCPOS})
    @Operation(summary = "Ticket (recibo corto) para impresora de recibos",
        description = "Datos mínimos para entregar al cliente: emisor, número, fecha, cliente, líneas, totales, forma de pago y "
            + "estado de autorización con la clave de acceso. formato=texto (por defecto, texto plano ya ajustado al papel) "
            + "o escpos (bytes ESC/POS para enviar tal cual a la impresora, con negrita y corte; solo ASCII). "
            + "ancho = milímetros del papel, del catálogo ancho_ticket; sin él, el de la empresa (empresa.ancho_ticket) o 80. La cabecera Ancho-Ticket-Mm dice cuál se usó. Se puede pedir en cualquier estado; no reemplaza al RIDE. "
            + "Disponible para factura, nota de crédito, nota de débito y liquidación de compra.")
    @APIResponse(responseCode = "200", description = "El ticket")
    @APIResponse(responseCode = "400", description = "Formato o ancho inválido, o tipo de comprobante sin ticket")
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado")
    public Uni<Response> obtenerTicket(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id,
            @Parameter(description = "texto | escpos") @QueryParam(FormatoTicket.PARAMETRO) @DefaultValue(FormatoTicket.POR_DEFECTO) String formato,
            @Parameter(description = "Ancho del papel en mm, del catálogo ancho_ticket (por defecto el de la empresa)") @QueryParam(AnchoTicket.PARAMETRO) Integer ancho) {
        return ticketService.generar(id, tokenPrincipal.getRuc(), formato, ancho).map(ticket -> Response
            .ok(ticket.contenido(), ticket.formato().tipoContenido())
            .header(HttpHeaders.CONTENT_DISPOSITION, ticket.formato().disposicion() + NOMBRE_ARCHIVO.formatted(
                ticket.claveAcceso(), ticket.formato().extension()))
            .header(CABECERA_ANCHO_TICKET, ticket.anchoMilimetros())
            .build());
    }

    @POST
    @Path("/comprobantes/{id}/reenviar-correo")
    @PermisoDeModulo("consulta-comprobantes")
    @Operation(summary = "Reenviar el correo del comprobante",
        description = "Vuelve a enviar al receptor el RIDE y el XML autorizado, p. ej. cuando el primer envío falló "
            + "(NOTIFICACION_FALLIDA). Es asíncrono: el resultado queda en GET /notificaciones/comprobante/{id}.")
    @APIResponse(responseCode = "202", description = "Reenvío aceptado")
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado")
    @APIResponse(responseCode = "409", description = "No está autorizado, no tiene RIDE o no tiene correo del receptor")
    public Uni<Response> reenviarCorreo(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id) {
        tokenPrincipal.exigirEscritura();
        return exigirLimite(OperacionLimitada.REENVIO_CORREO)
            .chain(() -> reenvioService.reenviarCorreo(id, tokenPrincipal.getRuc()))
            .map(resultadoVacio -> Respuestas.aceptado());
    }

    @GET
    @Path("/comprobantes/{id}/anulacion")
    @PermisoDeModulo("consulta-comprobantes")
    @Operation(summary = "Consultar si un comprobante se puede anular",
        description = "Si la norma permite anularlo, hasta qué día y si el receptor debe aceptarlo.")
    @APIResponse(responseCode = "200", description = "Condición de anulación",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = CondicionAnulacionResponse.class)))
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado")
    public Uni<CondicionAnulacionResponse> consultarAnulacion(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id) {
        return anulacionService.consultarCondicion(id, tokenPrincipal.getRuc());
    }

    @POST
    @Path("/comprobantes/{id}/anulacion")
    @PermisoDeModulo("consulta-comprobantes")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Registrar la anulación de un comprobante",
        description = "Deja constancia (estado ANULADO, fecha y motivo) de que el comprobante autorizado se anuló en el portal del SRI; "
            + "no lo anula ante el SRI. Solo el rol ADMIN. Un comprobante anulado deja de contar en los reportes y deshace su movimiento de inventario. Se rechaza fuera de plazo, a consumidor final o sin la aceptación del receptor cuando se exige.")
    @APIResponse(responseCode = "200", description = "Anulación registrada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ComprobanteResponse.class)))
    @APIResponse(responseCode = "404", description = "Comprobante no encontrado")
    @APIResponse(responseCode = "409", description = "El comprobante no está autorizado por el SRI")
    public Uni<Response> anular(@Parameter(description = "Id del comprobante", required = true) @PathParam("id") UUID id,
            @NotNull @Valid AnularComprobanteRequest request) {
        tokenPrincipal.exigirAdmin();
        return anulacionService.anular(id, tokenPrincipal.getRuc(), request).map(Respuestas::actualizado);
    }
}
