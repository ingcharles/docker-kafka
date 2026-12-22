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
import com.facturacion.identidad.application.dto.ActualizarOpcionMenuRequest;
import com.facturacion.identidad.application.dto.CrearOpcionMenuRequest;
import com.facturacion.identidad.application.dto.OpcionCatalogoResponse;
import com.facturacion.identidad.application.service.CatalogoMenuService;

/**
 * El árbol de opciones del menú: carpetas (sin módulo, ruta ni permiso) y pantallas, de cualquier profundidad.
 * Cualquier sesión lo puede leer y solo un super administrador lo cambia.
 */
@Path("/accesos/opciones-menu")
@Produces(MediaType.APPLICATION_JSON)
@Autenticado
@SecurityRequirement(name = "token")
@Tag(name = "Catálogo del menú", description = "Módulos del frontend y el árbol de opciones (carpetas y pantallas) que muestra el menú")
public class OpcionMenuResource {

    private static final String RUTA_OPCIONES = "/accesos/opciones-menu/";
    private static final Orden ORDEN_OPCIONES = new Orden("orden", true);

    private final CatalogoMenuService servicio;
    private final SesionActual sesionActual;

    @Inject
    public OpcionMenuResource(CatalogoMenuService servicio, SesionActual sesionActual) {
        this.servicio = servicio;
        this.sesionActual = sesionActual;
    }

    @GET
    @Operation(summary = "Listar las opciones del menú",
        description = "Paginado y ordenable (`sort`: codigo, ruta, etiqueta, orden, permiso, hijos). Filtros: `padre` (código de "
            + "la carpeta que las contiene), `modulo` y `q` (código o etiqueta).")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<OpcionCatalogoResponse>> listarOpciones(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("padre") String padre, @QueryParam("modulo") String modulo, @QueryParam("q") String texto) {
        return servicio.listarOpciones(padre, modulo, texto, paginaRequest.getPage(), paginaRequest.getLimit(),
            paginaRequest.ordenar(CatalogoMenuService.CAMPOS_ORDENABLES_OPCIONES, ORDEN_OPCIONES));
    }

    @POST
    @Operation(summary = "Crear una carpeta o una pantalla del menú", description = "Solo un super administrador. Una pantalla "
        + "lleva `modulo`, `ruta`, `permiso` (de ese módulo) y `padre`; una carpeta no lleva módulo, ruta ni permiso. "
        + "El `padre` es el código de una carpeta y puede ser de cualquier nivel.")
    @APIResponse(responseCode = "201", description = "Creada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = OpcionCatalogoResponse.class)))
    @APIResponse(responseCode = "400", description = "La opción no cumple la forma de pantalla ni la de carpeta, o el padre no es válido")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe el padre, el módulo o el permiso")
    @APIResponse(responseCode = "409", description = "Ya existe el código o la ruta del módulo")
    public Uni<Response> crearOpcion(@Valid CrearOpcionMenuRequest request) {
        return servicio.crearOpcion(sesionActual.getUsuarioId(), request)
            .map(opcion -> Respuestas.creado(URI.create(RUTA_OPCIONES + opcion.codigo()), opcion));
    }

    @PUT
    @Path("/{codigo}")
    @Operation(summary = "Cambiar una opción del menú", description = "Solo un super administrador. Sirve también para moverla a otra carpeta.")
    @APIResponse(responseCode = "200", description = "Actualizada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = OpcionCatalogoResponse.class)))
    @APIResponse(responseCode = "400", description = "La opción no es válida o el padre queda dentro de ella")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe la opción")
    public Uni<Response> actualizarOpcion(@Parameter(description = "Código de la opción", required = true) @PathParam("codigo") String codigo,
            @Valid ActualizarOpcionMenuRequest request) {
        return servicio.actualizarOpcion(sesionActual.getUsuarioId(), codigo, request).map(Respuestas::actualizado);
    }

    @DELETE
    @Path("/{codigo}")
    @Operation(summary = "Borrar una opción del menú", description = "Solo un super administrador. Una carpeta debe estar vacía.")
    @APIResponse(responseCode = "204", description = "Borrada")
    @APIResponse(responseCode = "403", description = "No es super administrador")
    @APIResponse(responseCode = "404", description = "No existe la opción")
    @APIResponse(responseCode = "409", description = "La carpeta todavía tiene opciones dentro")
    public Uni<Response> eliminarOpcion(@Parameter(description = "Código de la opción", required = true) @PathParam("codigo") String codigo) {
        return servicio.eliminarOpcion(sesionActual.getUsuarioId(), codigo).map(ignorado -> Respuestas.sinContenido());
    }
}
