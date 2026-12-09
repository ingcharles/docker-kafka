package com.facturacion.identidad.infrastructure.rest;

import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.Parameter;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.security.SecurityRequirement;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.identidad.application.dto.ExcepcionPermisoResponse;
import com.facturacion.identidad.application.dto.GuardarExcepcionRequest;
import com.facturacion.identidad.application.service.AccesoService;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;

/** Excepciones de permisos de una persona dentro de una empresa; las gestiona un ADMIN de esa empresa. */
@Path("/empresas/{ruc}/usuarios/{usuarioId}/permisos")
@Produces(MediaType.APPLICATION_JSON)
@Autenticado
@SecurityRequirement(name = "token")
@Tag(name = "Excepciones de permisos", description = "Permisos que se agregan (CONCEDER) o quitan (DENEGAR) a una persona sobre su rol en una empresa")
public class ExcepcionPermisoResource {

    private static final Orden ORDEN_POR_DEFECTO = new Orden("permiso", true);

    private final AccesoService accesoService;
    private final SesionActual sesionActual;

    @Inject
    public ExcepcionPermisoResource(AccesoService accesoService, SesionActual sesionActual) {
        this.accesoService = accesoService;
        this.sesionActual = sesionActual;
    }

    @GET
    @Operation(summary = "Listar las excepciones de una persona", description = "Solo un ADMIN del ruc. Paginado y ordenable (`sort`: permiso, efecto).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "403", description = "El usuario autenticado no es ADMIN de este ruc")
    @APIResponse(responseCode = "404", description = "Esa persona no está asociada a este ruc")
    public Uni<PaginadoResponse<ExcepcionPermisoResponse>> listar(
            @Parameter(description = "RUC de la empresa", required = true) @PathParam("ruc") String ruc,
            @Parameter(description = "Id de la persona", required = true) @PathParam("usuarioId") UUID usuarioId,
            @Valid @BeanParam PaginaRequest paginaRequest) {
        return accesoService.listarExcepciones(sesionActual.getUsuarioId(), ruc, usuarioId, paginaRequest.getPage(),
            paginaRequest.getLimit(), paginaRequest.ordenar(AccesoService.CAMPOS_ORDENABLES_EXCEPCIONES, ORDEN_POR_DEFECTO));
    }

    @PUT
    @Path("/{permiso}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear o cambiar una excepción", description = "Solo un ADMIN del ruc, y nunca sobre sí mismo.")
    @APIResponse(responseCode = "200", description = "Excepción guardada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ExcepcionPermisoResponse.class)))
    @APIResponse(responseCode = "403", description = "No es ADMIN del ruc o intenta cambiar sus propios permisos")
    @APIResponse(responseCode = "404", description = "La persona o el permiso no existen")
    public Uni<Response> guardar(
            @Parameter(description = "RUC de la empresa", required = true) @PathParam("ruc") String ruc,
            @Parameter(description = "Id de la persona", required = true) @PathParam("usuarioId") UUID usuarioId,
            @Parameter(description = "Permiso, p. ej. inventario:write", required = true) @PathParam("permiso") String permiso,
            @NotNull @Valid GuardarExcepcionRequest request) {
        return accesoService.guardarExcepcion(sesionActual.getUsuarioId(), ruc, usuarioId, permiso, EfectoPermiso.valueOf(request.efecto()))
            .map(Respuestas::actualizado);
    }

    @DELETE
    @Path("/{permiso}")
    @Operation(summary = "Quitar una excepción", description = "Solo un ADMIN del ruc, y nunca sobre sí mismo. La persona vuelve a lo que da su rol.")
    @APIResponse(responseCode = "204", description = "Quitada")
    @APIResponse(responseCode = "404", description = "No existía esa excepción")
    public Uni<Response> quitar(
            @Parameter(description = "RUC de la empresa", required = true) @PathParam("ruc") String ruc,
            @Parameter(description = "Id de la persona", required = true) @PathParam("usuarioId") UUID usuarioId,
            @Parameter(description = "Permiso", required = true) @PathParam("permiso") String permiso) {
        return accesoService.eliminarExcepcion(sesionActual.getUsuarioId(), ruc, usuarioId, permiso)
            .map(ignorado -> Respuestas.sinContenido());
    }
}
