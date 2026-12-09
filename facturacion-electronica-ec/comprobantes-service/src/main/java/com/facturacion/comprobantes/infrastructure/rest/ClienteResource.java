package com.facturacion.comprobantes.infrastructure.rest;

import java.net.URI;
import java.util.Set;
import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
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
import com.facturacion.comprobantes.application.dto.ActualizarClienteRequest;
import com.facturacion.comprobantes.application.dto.CambiarEstadoClienteRequest;
import com.facturacion.comprobantes.application.dto.ClienteResponse;
import com.facturacion.comprobantes.application.dto.CrearClienteRequest;
import com.facturacion.comprobantes.application.service.ClienteService;
import com.facturacion.comprobantes.domain.model.vo.FiltroClientes;

/** Libreta de clientes (compradores) de la empresa de la api-key. */
@Path("/clientes")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Clientes", description = "Libreta de clientes de la empresa: se usa para autocompletar el comprador al emitir")
@PermisoDeModulo("clientes")
public class ClienteResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("razonSocial", "identificacion", "creadoEn", "actualizadoEn");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("razonSocial", true);

    private final ClienteService service;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public ClienteResource(ClienteService service, TokenPrincipal tokenPrincipal) {
        this.service = service;
        this.tokenPrincipal = tokenPrincipal;
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Registrar un cliente", description = "Queda en la empresa (RUC) de la api-key. La identificación es única por empresa.")
    @APIResponse(responseCode = "201", description = "Cliente registrado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ClienteResponse.class)))
    @APIResponse(responseCode = "409", description = "Ya existe un cliente con esa identificación")
    public Uni<Response> crear(@NotNull @Valid CrearClienteRequest request, @Context UriInfo uriInfo) {
        tokenPrincipal.exigirEscritura();
        return service.crear(tokenPrincipal.getRuc(), request).map(response -> {
            URI location = uriInfo.getAbsolutePathBuilder().path(response.id().toString()).build();
            return Respuestas.creado(location, response);
        });
    }

    @GET
    @Operation(summary = "Listar clientes",
        description = "Paginado y ordenable (`sort`: razonSocial, identificacion, creadoEn, actualizadoEn). Filtros opcionales: `tipoIdentificacion`, `activo` y `q` (razón social, identificación o correo).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<ClienteResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("tipoIdentificacion") String tipoIdentificacion, @QueryParam("activo") Boolean activo,
            @QueryParam("q") String texto) {
        FiltroClientes filtro = new FiltroClientes(tokenPrincipal.getRuc(), tipoIdentificacion, activo, texto);
        return service.listarPaginado(paginaRequest.getPage(), paginaRequest.getLimit(), filtro,
                paginaRequest.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO));
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Obtener un cliente por id")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "Cliente no encontrado")
    public Uni<ClienteResponse> obtenerPorId(@Parameter(description = "Id del cliente", required = true) @PathParam("id") UUID id) {
        return service.obtenerPorId(tokenPrincipal.getRuc(), id);
    }

    @PUT
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar un cliente", description = "La identificación no cambia: identifica al cliente.")
    @APIResponse(responseCode = "200", description = "Actualizado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ClienteResponse.class)))
    @APIResponse(responseCode = "404", description = "Cliente no encontrado")
    public Uni<Response> actualizar(@Parameter(description = "Id del cliente", required = true) @PathParam("id") UUID id,
            @NotNull @Valid ActualizarClienteRequest request) {
        tokenPrincipal.exigirEscritura();
        return service.actualizar(tokenPrincipal.getRuc(), id, request).map(Respuestas::actualizado);
    }

    @PATCH
    @Path("/{id}/estado")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Dar de baja o reactivar un cliente", description = "No se borra: queda el historial. Un cliente inactivo se oculta con `activo=true` en el listado.")
    @APIResponse(responseCode = "200", description = "Estado cambiado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ClienteResponse.class)))
    @APIResponse(responseCode = "404", description = "Cliente no encontrado")
    public Uni<Response> cambiarEstado(@Parameter(description = "Id del cliente", required = true) @PathParam("id") UUID id,
            @NotNull @Valid CambiarEstadoClienteRequest request) {
        tokenPrincipal.exigirEscritura();
        return service.cambiarEstado(tokenPrincipal.getRuc(), id, request.activo()).map(Respuestas::actualizado);
    }
}
