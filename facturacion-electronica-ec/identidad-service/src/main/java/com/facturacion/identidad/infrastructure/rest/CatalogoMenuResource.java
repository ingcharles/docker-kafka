package com.facturacion.identidad.infrastructure.rest;

import java.net.URI;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.DELETE;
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
import com.facturacion.identidad.application.dto.ActualizarModuloRequest;
import com.facturacion.identidad.application.dto.ActualizarOpcionRequest;
import com.facturacion.identidad.application.dto.CrearModuloRequest;
import com.facturacion.identidad.application.dto.CrearOpcionRequest;
import com.facturacion.identidad.application.dto.ModuloCatalogoResponse;
import com.facturacion.identidad.application.dto.OpcionCatalogoResponse;
import com.facturacion.identidad.application.service.CatalogoMenuService;

/** Módulos del menú y sus pantallas: lo puede leer cualquier sesión y solo un super administrador lo cambia. */
@Path("/accesos/modulos")
@Produces(MediaType.APPLICATION_JSON)
@Autenticado
@SecurityRequirement(name = "token")
@Tag(name = "Catálogo del menú", description = "Módulos del frontend, sus pantallas y los iconos que muestra el menú")
public class CatalogoMenuResource {

    private static final String RUTA_MODULO = "/accesos/modulos/";
    private static final String RUTA_OPCIONES = "/opciones/";
    private static final Orden ORDEN_MODULOS = new Orden("orden", true);
    private static final Orden ORDEN_OPCIONES = new Orden("orden", true);

    private final CatalogoMenuService servicio;
    private final SesionActual sesionActual;

    @Inject
    public CatalogoMenuResource(CatalogoMenuService servicio, SesionActual sesionActual) {
        this.servicio = servicio;
        this.sesionActual = sesionActual;
    }

    @GET
    @Operation(summary = "Listar los módulos del menú",
        description = "Paginado y ordenable (`sort`: codigo, etiqueta, orden, opciones). Filtro `q` (código o etiqueta).")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<ModuloCatalogoResponse>> listarModulos(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("q") String texto) {
        return servicio.listarModulos(paginaRequest.getPage(), paginaRequest.getLimit(), texto,
            paginaRequest.ordenar(CatalogoMenuService.CAMPOS_ORDENABLES_MODULOS, ORDEN_MODULOS));
    }

    @POST
    @Operation(summary = "Crear un módulo", description = "Solo un super administrador. Crea también sus permisos "
        + "`<codigo>:access`, `<codigo>:read` y `<codigo>:write`; el rol que debe darlos se asigna en `/accesos/roles`.")
    @APIResponse(responseCode = "201", description = "Creado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ModuloCatalogoResponse.class)))
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "409", description = "Ya existe el módulo")
    public Uni<Response> crearModulo(@Valid CrearModuloRequest request) {
        return servicio.crearModulo(sesionActual.getUsuarioId(), request)
            .map(modulo -> Respuestas.creado(URI.create(RUTA_MODULO + modulo.codigo()), modulo));
    }

    @PUT
    @Path("/{codigo}")
    @Operation(summary = "Cambiar la etiqueta, el orden o el icono de un módulo", description = "Solo un super administrador.")
    @APIResponse(responseCode = "200", description = "Actualizado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ModuloCatalogoResponse.class)))
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el módulo")
    public Uni<Response> actualizarModulo(@Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo,
            @Valid ActualizarModuloRequest request) {
        return servicio.actualizarModulo(sesionActual.getUsuarioId(), codigo, request).map(Respuestas::actualizado);
    }

    @DELETE
    @Path("/{codigo}")
    @Operation(summary = "Borrar un módulo", description = "Solo un super administrador. El módulo no debe tener pantallas; "
        + "se borran también sus permisos y lo que los roles y las personas tenían asignado de ellos.")
    @APIResponse(responseCode = "204", description = "Borrado")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el módulo")
    @APIResponse(responseCode = "409", description = "El módulo todavía tiene pantallas")
    public Uni<Response> eliminarModulo(@Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo) {
        return servicio.eliminarModulo(sesionActual.getUsuarioId(), codigo).map(ignorado -> Respuestas.sinContenido());
    }

    @GET
    @Path("/{codigo}/opciones")
    @Operation(summary = "Listar las pantallas de un módulo",
        description = "Paginado y ordenable (`sort`: ruta, etiqueta, orden, permiso).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "404", description = "No existe el módulo")
    public Uni<PaginadoResponse<OpcionCatalogoResponse>> listarOpciones(
            @Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo,
            @Valid @BeanParam PaginaRequest paginaRequest) {
        return servicio.listarOpciones(codigo, paginaRequest.getPage(), paginaRequest.getLimit(),
            paginaRequest.ordenar(CatalogoMenuService.CAMPOS_ORDENABLES_OPCIONES, ORDEN_OPCIONES));
    }

    @POST
    @Path("/{codigo}/opciones")
    @Operation(summary = "Agregar una pantalla a un módulo",
        description = "Solo un super administrador. El permiso debe existir y ser del mismo módulo.")
    @APIResponse(responseCode = "201", description = "Creada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = OpcionCatalogoResponse.class)))
    @APIResponse(responseCode = "400", description = "El permiso es de otro módulo")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el módulo o el permiso")
    @APIResponse(responseCode = "409", description = "El módulo ya tiene esa pantalla")
    public Uni<Response> crearOpcion(@Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo,
            @Valid CrearOpcionRequest request) {
        return servicio.crearOpcion(sesionActual.getUsuarioId(), codigo, request)
            .map(opcion -> Respuestas.creado(URI.create(RUTA_MODULO + codigo + RUTA_OPCIONES + opcion.ruta()), opcion));
    }

    @PUT
    @Path("/{codigo}/opciones/{ruta: .+}")
    @Operation(summary = "Cambiar el texto, el orden, el permiso o el icono de una pantalla", description = "Solo un super administrador.")
    @APIResponse(responseCode = "200", description = "Actualizada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = OpcionCatalogoResponse.class)))
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe la pantalla")
    public Uni<Response> actualizarOpcion(@Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo,
            @Parameter(description = "Ruta de la pantalla dentro del micro", required = true) @PathParam("ruta") String ruta,
            @Valid ActualizarOpcionRequest request) {
        return servicio.actualizarOpcion(sesionActual.getUsuarioId(), codigo, ruta, request).map(Respuestas::actualizado);
    }

    @DELETE
    @Path("/{codigo}/opciones/{ruta: .+}")
    @Operation(summary = "Quitar una pantalla de un módulo", description = "Solo un super administrador.")
    @APIResponse(responseCode = "204", description = "Quitada")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe la pantalla")
    public Uni<Response> eliminarOpcion(@Parameter(description = "Código del módulo", required = true) @PathParam("codigo") String codigo,
            @Parameter(description = "Ruta de la pantalla", required = true) @PathParam("ruta") String ruta) {
        return servicio.eliminarOpcion(sesionActual.getUsuarioId(), codigo, ruta).map(ignorado -> Respuestas.sinContenido());
    }
}
