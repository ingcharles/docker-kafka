package com.facturacion.comprobantes.infrastructure.rest;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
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

import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermiteSuperAdmin;
import com.facturacion.commons.security.RequisitoSeguridadOpenApiFilter;
import com.facturacion.commons.security.SoloSuperAdmin;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.comprobantes.application.dto.ColumnaCatalogoResponse;
import com.facturacion.comprobantes.application.mapper.ColumnaCatalogoResponseMapper;
import com.facturacion.comprobantes.application.service.CatalogoAdminService;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Catálogos del SRI de este servicio. Lectura: cualquier api-key válida o el token de super admin (los catálogos no
 * pertenecen a una empresa, así que leerlos no exige tener una activa). Escritura (registrar, actualizar, cambiar estado): solo el token de super
 * admin de la plataforma; los catálogos son globales y una api-key de empresa no debe poder cambiarlos para todas las demás.
 */
@Tag(name = "Catálogos del SRI", description = "Tarifas de IVA e ICE, retenciones, formas de pago y demás tablas de la ficha técnica; globales a la plataforma")
@Path("/catalogos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class CatalogoResource {

    private final CatalogoAdminService service;
    private final ColumnaCatalogoResponseMapper columnaMapper;

    @Inject
    public CatalogoResource(CatalogoAdminService service, ColumnaCatalogoResponseMapper columnaMapper) {
        this.service = service;
        this.columnaMapper = columnaMapper;
    }

    @GET
    @PermiteSuperAdmin
    @Operation(summary = "Listar los nombres de los catálogos")
    public List<String> listarCatalogos() {
        return Catalogo.nombres();
    }

    /** Describe las columnas de un catálogo para construir su formulario sin listas escritas en el cliente. */
    @GET
    @Path("/{catalogo}/columnas")
    @PermiteSuperAdmin
    @Operation(summary = "Describir las columnas de un catálogo",
        description = "Nombre, tipo (`TEXTO`, `DECIMAL`, `FECHA`, `BOOLEANO`), si es clave, si es obligatoria, longitud máxima y valor por defecto de cada columna.")
    @APIResponse(responseCode = "200", description = "Columnas del catálogo",
        content = @Content(mediaType = MediaType.APPLICATION_JSON,
            schema = @Schema(implementation = ColumnaCatalogoResponse.class, type = SchemaType.ARRAY)))
    @APIResponse(responseCode = "404", description = "Catálogo inexistente")
    public List<ColumnaCatalogoResponse> listarColumnas(@PathParam("catalogo") String catalogo) {
        return columnaMapper.toResponses(obtenerDefinicion(catalogo).columnas());
    }

    /** {@code vigentes=true}: solo activos y vigentes en {@code fecha} (yyyy-MM-dd, hoy por defecto). */
    @GET
    @Path("/{catalogo}")
    @PermiteSuperAdmin
    @Operation(summary = "Listar las filas de un catálogo",
        description = "Con `vigentes=true` solo las activas y vigentes en `fecha` (yyyy-MM-dd, hoy por defecto); con `activo=true|false` filtra por estado. Las columnas dependen del catálogo. Paginado (`page`, `limit`); el orden es el de la clave del catálogo.")
    @APIResponse(responseCode = "200", description = "Página de filas del catálogo")
    @APIResponse(responseCode = "400", description = "Catálogo inexistente o fecha inválida")
    public Uni<PaginadoResponse<Map<String, Object>>> listar(@PathParam("catalogo") String catalogo,
            @QueryParam("vigentes") boolean vigentes, @QueryParam("fecha") String fecha, @QueryParam("activo") Boolean activo,
            @Valid @BeanParam PaginaRequest pagina) {
        CatalogoDef definicion = obtenerDefinicion(catalogo);
        LocalDate dia;
        try {
            dia = fecha == null || fecha.isBlank() ? null : LocalDate.parse(fecha);
        } catch (DateTimeParseException excepcion) {
            throw new ErrorNegocioException(CodigoError.FECHA_INVALIDA, fecha);
        }
        return service.listar(definicion, vigentes, dia, activo, pagina.getPage(), pagina.getLimit());
    }

    /** Registra una fila nueva del catálogo (409 si la clave ya existe). Solo el super admin de la plataforma. */
    @POST
    @Path("/{catalogo}")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Registrar una fila de un catálogo",
        description = "Solo el super administrador de la plataforma. Falla con 409 si ya existe una fila con la misma clave. Rige desde la siguiente emisión, sin redesplegar.")
    @APIResponse(responseCode = "201", description = "Fila registrada")
    @APIResponse(responseCode = "409", description = "Ya existe una fila con esa clave")
    public Uni<Response> registrar(@PathParam("catalogo") String catalogo, Map<String, Object> body) {
        return service.crear(obtenerDefinicion(catalogo), body).map(Respuestas::creado);
    }

    /** Cambia los datos de una fila existente (la clave identifica la fila y no se modifica). */
    @PUT
    @Path("/{catalogo}")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Actualizar una fila de un catálogo",
        description = "Solo el super administrador de la plataforma. La clave identifica la fila y no cambia; 404 si no existe (para crearla usa POST).")
    @APIResponse(responseCode = "200", description = "Fila actualizada")
    @APIResponse(responseCode = "404", description = "No existe una fila con esa clave")
    public Uni<Response> actualizar(@PathParam("catalogo") String catalogo, Map<String, Object> body) {
        return service.actualizar(obtenerDefinicion(catalogo), body).map(Respuestas::actualizado);
    }

    /** Da de baja o reactiva una fila: el body lleva la clave y {@code activo}. No se borra: el histórico la necesita. */
    @PATCH
    @Path("/{catalogo}/estado")
    @SoloSuperAdmin
    @SecurityRequirement(name = RequisitoSeguridadOpenApiFilter.ESQUEMA_SUPER_ADMIN)
    @Operation(summary = "Cambiar el estado de una fila de un catálogo",
        description = "Solo el super administrador de la plataforma. El body lleva las columnas clave y `activo` (true/false). 404 si la fila no existe.")
    @APIResponse(responseCode = "200", description = "Estado cambiado")
    @APIResponse(responseCode = "404", description = "No existe una fila con esa clave")
    public Uni<Response> cambiarEstado(@PathParam("catalogo") String catalogo, Map<String, Object> body) {
        return service.cambiarEstado(obtenerDefinicion(catalogo), body).map(Respuestas::actualizado);
    }

    private static CatalogoDef obtenerDefinicion(String catalogo) {
        return CatalogoDef.buscar(catalogo).orElseThrow(
            () -> new ErrorNegocioException(CodigoError.CATALOGO_NO_ENCONTRADO, catalogo, Catalogo.nombres()));
    }
}
