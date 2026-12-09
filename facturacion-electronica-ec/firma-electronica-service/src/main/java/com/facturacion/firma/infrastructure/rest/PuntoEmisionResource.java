package com.facturacion.firma.infrastructure.rest;

import java.net.URI;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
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

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermisoDeModulo;
import com.facturacion.firma.application.dto.ActualizarPuntoEmisionRequest;
import com.facturacion.firma.application.dto.CrearPuntoEmisionRequest;
import com.facturacion.firma.application.dto.PuntoEmisionResponse;
import com.facturacion.firma.application.service.PuntoEmisionService;
import com.facturacion.firma.infrastructure.security.AccesoEmpresa;

/** CRUD de puntos de emisión de un establecimiento — ver {@link PuntoEmisionService}. */
@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Puntos de emisión", description = "Puntos de emisión (ptoEmi) de un establecimiento")
@PermisoDeModulo("configuracion-empresa")
public class PuntoEmisionResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("codigo", "descripcion", "creadoEn");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("codigo", true);

    private final PuntoEmisionService puntoEmisionService;
    private final AccesoEmpresa acceso;

    @Inject
    public PuntoEmisionResource(PuntoEmisionService puntoEmisionService, AccesoEmpresa acceso) {
        this.puntoEmisionService = puntoEmisionService;
        this.acceso = acceso;
    }

    @POST
    @Path("/{empresaId}/establecimientos/{establecimientoId}/puntos-emision")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Registrar un punto de emisión", description = "Código de 3 dígitos (ptoEmi de la ficha técnica del SRI), único por establecimiento.")
    @APIResponse(responseCode = "201", description = "Punto de emisión creado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = PuntoEmisionResponse.class)))
    @APIResponse(responseCode = "404", description = "Empresa o establecimiento no encontrado")
    @APIResponse(responseCode = "409", description = "Ya existe un punto de emisión con ese código para este establecimiento")
    public Uni<Response> crear(
            @Parameter(description = "Id de la empresa", required = true) @PathParam("empresaId") UUID empresaId,
            @Parameter(description = "Id del establecimiento", required = true)
            @PathParam("establecimientoId") UUID establecimientoId,
            @NotNull @Valid CrearPuntoEmisionRequest request, @Context UriInfo uriInfo) {
        return acceso.exigirEstablecimientoAdmin(empresaId, establecimientoId)
            .chain(() -> puntoEmisionService.crear(empresaId, establecimientoId, request))
            .map(response -> {
                URI location = uriInfo.getBaseUriBuilder().path("puntos-emision")
                    .path(response.getId().toString()).build();
                return Respuestas.creado(location, response);
            });
    }

    @PUT
    @Path("/{empresaId}/establecimientos/{establecimientoId}/puntos-emision/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar un punto de emisión")
    @APIResponse(responseCode = "200", description = "Actualizado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = PuntoEmisionResponse.class)))
    @APIResponse(responseCode = "404", description = "Empresa, establecimiento o punto de emisión no encontrado")
    public Uni<Response> actualizar(
            @Parameter(description = "Id de la empresa", required = true) @PathParam("empresaId") UUID empresaId,
            @Parameter(description = "Id del establecimiento", required = true)
            @PathParam("establecimientoId") UUID establecimientoId,
            @Parameter(description = "Id del punto de emisión", required = true) @PathParam("id") UUID id,
            @NotNull @Valid ActualizarPuntoEmisionRequest request) {
        return acceso.exigirEstablecimientoAdmin(empresaId, establecimientoId)
            .chain(() -> puntoEmisionService.actualizar(empresaId, establecimientoId, id, request))
            .map(response -> Respuestas.actualizado(response));
    }

    @GET
    @Path("/{empresaId}/establecimientos/{establecimientoId}/puntos-emision")
    @Operation(summary = "Listar los puntos de emisión de un establecimiento")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<PuntoEmisionResponse>> listar(
            @Parameter(description = "Id de la empresa", required = true) @PathParam("empresaId") UUID empresaId,
            @Parameter(description = "Id del establecimiento", required = true)
            @PathParam("establecimientoId") UUID establecimientoId, @Valid @BeanParam PaginaRequest pagina) {
        List<Orden> orden = pagina.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO);
        return acceso.exigirEstablecimiento(empresaId, establecimientoId)
            .chain(() -> puntoEmisionService.listarPorEstablecimiento(establecimientoId, pagina.getPage(),
                pagina.getLimit(), orden));
    }

    @GET
    @Path("/{empresaId}/establecimientos/{establecimientoId}/puntos-emision/{id}")
    @Operation(summary = "Obtener un punto de emisión por id")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "Empresa, establecimiento o punto de emisión no encontrado")
    public Uni<PuntoEmisionResponse> obtener(
            @Parameter(description = "Id de la empresa", required = true) @PathParam("empresaId") UUID empresaId,
            @Parameter(description = "Id del establecimiento", required = true)
            @PathParam("establecimientoId") UUID establecimientoId,
            @Parameter(description = "Id del punto de emisión", required = true) @PathParam("id") UUID id) {
        return acceso.exigirEstablecimiento(empresaId, establecimientoId)
            .chain(() -> puntoEmisionService.obtener(establecimientoId, id));
    }
}
