package com.facturacion.identidad.infrastructure.rest;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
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
import com.facturacion.identidad.application.dto.PermisoCatalogoResponse;
import com.facturacion.identidad.application.dto.PermisoDeRolResponse;
import com.facturacion.identidad.application.dto.RolCatalogoResponse;
import com.facturacion.identidad.application.service.AccesoService;

/** Catálogo de roles y permisos de la plataforma: lo puede leer cualquier sesión y solo un super administrador lo cambia. */
@Path("/accesos")
@Produces(MediaType.APPLICATION_JSON)
@Autenticado
@SecurityRequirement(name = "token")
@Tag(name = "Catálogo de accesos", description = "Roles, permisos y qué permisos da cada rol")
public class AccesoCatalogoResource {

    private static final Orden ORDEN_ROLES = new Orden("codigo", true);
    private static final Orden ORDEN_PERMISOS = new Orden("codigo", true);
    private static final Orden ORDEN_PERMISOS_DE_ROL = new Orden("permiso", true);

    private final AccesoService accesoService;
    private final SesionActual sesionActual;

    @Inject
    public AccesoCatalogoResource(AccesoService accesoService, SesionActual sesionActual) {
        this.accesoService = accesoService;
        this.sesionActual = sesionActual;
    }

    @GET
    @Path("/roles")
    @Operation(summary = "Listar los roles",
        description = "Paginado y ordenable (`sort`: codigo, nombre, descripcion, permisos). Con `asignable=true` solo los que se pueden dar a una persona dentro de una empresa; con `false`, los que da el sistema.")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<RolCatalogoResponse>> listarRoles(@QueryParam("asignable") Boolean asignable,
            @Valid @BeanParam PaginaRequest paginaRequest) {
        return accesoService.listarRoles(paginaRequest.getPage(), paginaRequest.getLimit(), asignable,
            paginaRequest.ordenar(AccesoService.CAMPOS_ORDENABLES_ROLES, ORDEN_ROLES));
    }

    @GET
    @Path("/permisos")
    @Operation(summary = "Listar el catálogo de permisos",
        description = "Paginado y ordenable (`sort`: codigo, modulo, accion, descripcion). Filtros: modulo y q (código o descripción).")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<PermisoCatalogoResponse>> listarPermisos(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("modulo") String modulo, @QueryParam("q") String texto) {
        return accesoService.listarPermisos(paginaRequest.getPage(), paginaRequest.getLimit(), modulo, texto,
            paginaRequest.ordenar(AccesoService.CAMPOS_ORDENABLES_PERMISOS, ORDEN_PERMISOS));
    }

    @GET
    @Path("/roles/{rol}/permisos")
    @Operation(summary = "Listar los permisos con la marca de cuáles da un rol",
        description = "Paginado y ordenable (`sort`: permiso, modulo, accion, asignado). Filtro `asignado` (true/false).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "404", description = "No existe el rol")
    public Uni<PaginadoResponse<PermisoDeRolResponse>> listarPermisosDeRol(
            @Parameter(description = "Código del rol", required = true) @PathParam("rol") String rol,
            @QueryParam("asignado") Boolean asignado, @Valid @BeanParam PaginaRequest paginaRequest) {
        return accesoService.listarPermisosDeRol(rol, asignado, paginaRequest.getPage(), paginaRequest.getLimit(),
            paginaRequest.ordenar(AccesoService.CAMPOS_ORDENABLES_PERMISOS_DE_ROL, ORDEN_PERMISOS_DE_ROL));
    }

    @PUT
    @Path("/roles/{rol}/permisos/{permiso}")
    @Operation(summary = "Hacer que un rol dé un permiso", description = "Solo un super administrador. Si ya lo daba no cambia nada.")
    @APIResponse(responseCode = "200", description = "Asignado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = PermisoDeRolResponse.class)))
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el rol o el permiso")
    public Uni<Response> asignarPermiso(
            @Parameter(description = "Código del rol", required = true) @PathParam("rol") String rol,
            @Parameter(description = "Permiso, p. ej. inventario:write", required = true) @PathParam("permiso") String permiso) {
        return accesoService.asignarPermisoARol(sesionActual.getUsuarioId(), rol, permiso).map(Respuestas::actualizado);
    }

    @DELETE
    @Path("/roles/{rol}/permisos/{permiso}")
    @Operation(summary = "Quitar un permiso a un rol", description = "Solo un super administrador.")
    @APIResponse(responseCode = "204", description = "Quitado")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el rol o el rol no daba ese permiso")
    public Uni<Response> quitarPermiso(
            @Parameter(description = "Código del rol", required = true) @PathParam("rol") String rol,
            @Parameter(description = "Permiso", required = true) @PathParam("permiso") String permiso) {
        return accesoService.quitarPermisoDeRol(sesionActual.getUsuarioId(), rol, permiso)
            .map(ignorado -> Respuestas.sinContenido());
    }
}
