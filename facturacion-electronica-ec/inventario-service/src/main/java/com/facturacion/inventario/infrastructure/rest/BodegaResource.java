package com.facturacion.inventario.infrastructure.rest;

import java.net.URI;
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
import jakarta.ws.rs.QueryParam;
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
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.inventario.application.dto.ActualizarBodegaRequest;
import com.facturacion.inventario.application.dto.BodegaResponse;
import com.facturacion.inventario.application.dto.CrearBodegaRequest;
import com.facturacion.inventario.application.service.BodegaService;
import com.facturacion.inventario.domain.model.vo.FiltroBodegas;
import com.facturacion.inventario.infrastructure.security.AccesoEmpresa;

@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Bodegas", description = "Lugares donde se guarda la existencia de los productos (la principal es la de por defecto)")
@PermisoDeModulo("inventario")
public class BodegaResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("codigo", "nombre", "creadoEn");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("creadoEn", false);

    private final BodegaService bodegaService;
    private final TokenPrincipal tokenPrincipal;
    private final AccesoEmpresa acceso;

    @Inject
    public BodegaResource(BodegaService bodegaService, TokenPrincipal tokenPrincipal, AccesoEmpresa acceso) {
        this.bodegaService = bodegaService;
        this.tokenPrincipal = tokenPrincipal;
        this.acceso = acceso;
    }

    @POST
    @Path("/bodegas")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una bodega",
        description = "Queda en la empresa (RUC) de la api-key. La primera que se crea es la principal.")
    @APIResponse(responseCode = "201", description = "Bodega creada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = BodegaResponse.class)))
    @APIResponse(responseCode = "409", description = "Ya existe una bodega con ese código")
    public Uni<Response> crear(@NotNull @Valid CrearBodegaRequest request, @Context UriInfo uriInfo) {
        tokenPrincipal.exigirEscritura();
        return bodegaService.crear(tokenPrincipal.getRuc(), request)
            .map(response -> {
                URI location = uriInfo.getAbsolutePathBuilder().path(response.getId().toString()).build();
                return Respuestas.creado(location, response);
            });
    }

    @PUT
    @Path("/bodegas/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar una bodega",
        description = "Cambia nombre, dirección y estado; con `esPrincipal` en true pasa a ser la principal. La principal no se desactiva.")
    @APIResponse(responseCode = "200", description = "Actualizada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = BodegaResponse.class)))
    @APIResponse(responseCode = "400", description = "Se intentó desactivar la bodega principal")
    @APIResponse(responseCode = "404", description = "Bodega no encontrada")
    public Uni<Response> actualizar(
            @Parameter(description = "Id de la bodega", required = true) @PathParam("id") UUID id,
            @NotNull @Valid ActualizarBodegaRequest request) {
        return acceso.exigirBodegaEscritura(id).chain(() -> bodegaService.actualizar(id, request))
            .map(response -> Respuestas.actualizado(response));
    }

    @GET
    @Path("/bodegas/{id}")
    @Operation(summary = "Obtener una bodega por id")
    @APIResponse(responseCode = "200", description = "Encontrada")
    @APIResponse(responseCode = "404", description = "Bodega no encontrada")
    public Uni<BodegaResponse> obtenerPorId(
            @Parameter(description = "Id de la bodega", required = true) @PathParam("id") UUID id) {
        return acceso.exigirBodega(id).chain(() -> bodegaService.obtenerPorId(id));
    }

    @GET
    @Path("/bodegas")
    @Operation(summary = "Listar bodegas", description = "Paginado y ordenable (`sort`: codigo, nombre, creadoEn); solo las de la empresa de la api-key. Filtros opcionales: activa y q (código, nombre o dirección).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<BodegaResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("activa") Boolean activa, @QueryParam("q") String texto) {
        FiltroBodegas filtro = new FiltroBodegas(tokenPrincipal.getRuc(), activa, texto);
        return bodegaService.listarPaginado(paginaRequest.getPage(), paginaRequest.getLimit(), filtro,
            paginaRequest.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO));
    }
}
