package com.facturacion.identidad.infrastructure.rest;

import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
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

import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.identidad.application.dto.ApiKeyCreadaResponse;
import com.facturacion.identidad.application.dto.ApiKeyResponse;
import com.facturacion.identidad.application.dto.CrearApiKeyRequest;
import com.facturacion.identidad.application.service.ApiKeyService;

@Path("/api-keys")
@Produces(MediaType.APPLICATION_JSON)
@Autenticado
@SecurityRequirement(name = "token")
@Tag(name = "Api keys", description = "Credenciales que el resto del ecosistema usa para llamar a comprobantes-service y afines — ver ARQUITECTURA.md.")
public class ApiKeyResource {

    private static final Orden ORDEN_POR_DEFECTO = new Orden("fechaCreacion", false);

    private final ApiKeyService apiKeyService;
    private final SesionActual sesionActual;
    private final LimitadorDeUso limitador;

    @Inject
    public ApiKeyResource(ApiKeyService apiKeyService, SesionActual sesionActual, LimitadorDeUso limitador) {
        this.apiKeyService = apiKeyService;
        this.sesionActual = sesionActual;
        this.limitador = limitador;
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una api-key", description = "El valor solo se muestra en esta respuesta — no se puede volver a consultar después.")
    @APIResponse(responseCode = "201", description = "Api-key creada, con su valor",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ApiKeyCreadaResponse.class)))
    @APIResponse(responseCode = "403", description = "El usuario no está asociado al ruc indicado")
    @APIResponse(responseCode = "409", description = "Ya existe una api-key con ese nombre para este usuario")
    @APIResponse(responseCode = "429", description = "Límite de creación de api-keys del usuario o de la empresa superado")
    public Uni<Response> crear(@NotNull @Valid CrearApiKeyRequest request) {
        return apiKeyService.exigirAsociacion(sesionActual.getUsuarioId(), request.getRuc())
            .chain(() -> limitador.exigir(OperacionLimitada.CREACION_API_KEY, sesionActual.getUsuarioId(),
                request.getRuc()))
            .chain(() -> apiKeyService.crear(sesionActual.getUsuarioId(), request))
            .map(response -> Respuestas.creado(response));
    }

    @GET
    @Operation(summary = "Listar las api-keys del usuario autenticado",
        description = "Paginado y ordenable (`sort`: nombre, ruc, fechaCreacion, fechaExpiracion). Filtros opcionales: q (nombre), ruc y revocada. Nunca incluye el valor real de la key.")
    @APIResponse(responseCode = "200", description = "Listado de api-keys")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<ApiKeyResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("q") String texto, @QueryParam("ruc") String ruc, @QueryParam("revocada") Boolean revocada) {
        return apiKeyService.listar(sesionActual.getUsuarioId(), texto, ruc, revocada, paginaRequest.getPage(),
            paginaRequest.getLimit(), paginaRequest.ordenar(ApiKeyService.CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO));
    }

    @DELETE
    @Path("/{id}")
    @Operation(summary = "Revocar una api-key", description = "Efectiva al instante en todos los servicios (se publica en facturacion.apikey.revocaciones.v1). Es idempotente.")
    @APIResponse(responseCode = "204", description = "Revocada")
    @APIResponse(responseCode = "404", description = "No existe, o no es del usuario autenticado")
    public Uni<Response> revocar(@Parameter(description = "Id de la api-key") @PathParam("id") UUID id) {
        return apiKeyService.revocar(sesionActual.getUsuarioId(), id)
            .map(ignorado -> Respuestas.sinContenido());
    }
}
