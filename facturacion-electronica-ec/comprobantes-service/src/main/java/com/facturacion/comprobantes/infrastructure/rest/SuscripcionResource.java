package com.facturacion.comprobantes.infrastructure.rest;

import java.util.List;
import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.enums.SchemaType;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.security.SecurityRequirement;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.RequisitoSeguridadOpenApiFilter;
import com.facturacion.commons.security.SoloSuperAdmin;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.comprobantes.application.dto.CrearSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.PagoSuscripcionResponse;
import com.facturacion.comprobantes.application.dto.RegistrarPagoSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.SuscripcionResponse;
import com.facturacion.comprobantes.application.service.SuscripcionService;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;

/** Venta de planes: solo el super administrador de la plataforma. Los planes se mantienen en /catalogos/plan. */
@Path("/suscripciones")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Planes y suscripciones", description = "Planes prepago de comprobantes por empresa o establecimiento")
public class SuscripcionResource {

    private final SuscripcionService service;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public SuscripcionResource(SuscripcionService service, TokenPrincipal tokenPrincipal) {
        this.service = service;
        this.tokenPrincipal = tokenPrincipal;
    }

    @GET
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Listar las suscripciones", description = "De la más reciente a la más antigua.")
    public Uni<PaginadoResponse<SuscripcionResponse>> listar(@QueryParam("ruc") String ruc,
            @QueryParam("estado") EstadoSuscripcion estado, @Valid @BeanParam PaginaRequest pagina) {
        return service.listar(new FiltroSuscripciones(ruc, estado), pagina.getPage(), pagina.getLimit());
    }

    @POST
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Contratar un plan para una empresa", description = "Queda pendiente de pago; un plan de precio cero se activa de inmediato.")
    @APIResponse(responseCode = "201", description = "Suscripción registrada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = SuscripcionResponse.class)))
    @APIResponse(responseCode = "404", description = "El plan no existe o está dado de baja")
    public Uni<Response> crear(@NotNull @Valid CrearSuscripcionRequest request) {
        return service.crear(request, tokenPrincipal.getUsuarioId()).map(Respuestas::creado);
    }

    @POST
    @Path("/{id}/pagos")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Registrar un pago",
        description = "Al cubrir el total la suscripción se activa y la empresa emisora factura el plan al cliente.")
    @APIResponse(responseCode = "200", description = "La suscripción con el pago aplicado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = SuscripcionResponse.class)))
    @APIResponse(responseCode = "400", description = "El pago supera el saldo o la forma de pago no vale")
    @APIResponse(responseCode = "409", description = "La suscripción no admite pagos o falta la empresa emisora")
    public Uni<Response> registrarPago(@PathParam("id") UUID id, @NotNull @Valid RegistrarPagoSuscripcionRequest request) {
        return service.registrarPago(id, request, tokenPrincipal.getUsuarioId()).map(Respuestas::actualizado);
    }

    @GET
    @Path("/{id}/pagos")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Listar los pagos de una suscripción")
    @APIResponse(responseCode = "200", description = "Pagos, del más reciente al más antiguo",
        content = @Content(mediaType = MediaType.APPLICATION_JSON,
            schema = @Schema(type = SchemaType.ARRAY, implementation = PagoSuscripcionResponse.class)))
    public Uni<List<PagoSuscripcionResponse>> listarPagos(@PathParam("id") UUID id) {
        return service.listarPagos(id);
    }

    @POST
    @Path("/{id}/anulacion")
    @Consumes(MediaType.WILDCARD)
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Anular una suscripción", description = "Deja de cubrir emisiones. Su factura, si la hay, se anula aparte.")
    @APIResponse(responseCode = "200", description = "Anulada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = SuscripcionResponse.class)))
    @APIResponse(responseCode = "409", description = "Ya estaba anulada")
    public Uni<Response> anular(@PathParam("id") UUID id) {
        return service.anular(id).map(Respuestas::actualizado);
    }

    @GET
    @Path("/establecimientos")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Establecimientos activos de una empresa", description = "Para contratar un plan de uno solo de ellos.")
    public Uni<List<String>> listarEstablecimientos(@NotBlank @QueryParam("ruc") String ruc) {
        return service.listarEstablecimientos(ruc);
    }

    @GET
    @Path("/emisor")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Ver la empresa que factura los planes")
    @APIResponse(responseCode = "200", description = "Datos de emisor",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = EmpresaRequest.class)))
    @APIResponse(responseCode = "404", description = "No se ha configurado")
    public Uni<EmpresaRequest> obtenerEmisor() {
        return service.obtenerEmisor();
    }

    @PUT
    @Path("/emisor")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Definir la empresa que factura los planes",
        description = "Debe estar registrada como cualquier otra, con certificado, establecimiento y punto de emisión.")
    @APIResponse(responseCode = "200", description = "Guardada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = EmpresaRequest.class)))
    public Uni<Response> guardarEmisor(@NotNull @Valid EmpresaRequest request) {
        return service.guardarEmisor(request, tokenPrincipal.getUsuarioId()).map(Respuestas::actualizado);
    }
}
