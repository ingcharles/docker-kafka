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
import jakarta.ws.rs.QueryParam;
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
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.inventario.application.dto.ActualizarCategoriaRequest;
import com.facturacion.inventario.application.dto.CategoriaResponse;
import com.facturacion.inventario.application.dto.CrearCategoriaRequest;
import com.facturacion.inventario.application.service.CategoriaService;
import com.facturacion.inventario.domain.model.enums.TipoCategoria;
import com.facturacion.inventario.domain.model.vo.FiltroCategorias;
import com.facturacion.inventario.infrastructure.security.AccesoEmpresa;

@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Categorías", description = "Clasificación de ítems facturables (producto, servicio, o ambos)")
@PermisoDeModulo("inventario")
public class CategoriaResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("nombre", "creadoEn");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("nombre", true);

    private final CategoriaService categoriaService;
    private final TokenPrincipal tokenPrincipal;
    private final AccesoEmpresa acceso;

    @Inject
    public CategoriaResource(CategoriaService categoriaService, TokenPrincipal tokenPrincipal,
            AccesoEmpresa acceso) {
        this.categoriaService = categoriaService;
        this.tokenPrincipal = tokenPrincipal;
        this.acceso = acceso;
    }

    @POST
    @Path("/categorias")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una categoría", description = "Queda en la empresa (RUC) de la api-key.")
    @APIResponse(responseCode = "201", description = "Categoría creada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = CategoriaResponse.class)))
    public Uni<Response> crear(@NotNull @Valid CrearCategoriaRequest request, @Context UriInfo uriInfo) {
        tokenPrincipal.exigirEscritura();
        return categoriaService.crear(tokenPrincipal.getRuc(), request)
            .map(response -> {
                URI location = uriInfo.getAbsolutePathBuilder().path(response.getId().toString()).build();
                return Respuestas.creado(location, response);
            });
    }

    @PUT
    @Path("/categorias/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar una categoría")
    @APIResponse(responseCode = "200", description = "Actualizada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = CategoriaResponse.class)))
    @APIResponse(responseCode = "404", description = "Categoría no encontrada")
    public Uni<Response> actualizar(
            @Parameter(description = "Id de la categoría", required = true) @PathParam("id") UUID id,
            @NotNull @Valid ActualizarCategoriaRequest request) {
        return acceso.exigirCategoriaEscritura(id).chain(() -> categoriaService.actualizar(id, request))
            .map(response -> Respuestas.actualizado(response));
    }

    @GET
    @Path("/categorias/{id}")
    @Operation(summary = "Obtener una categoría por id")
    @APIResponse(responseCode = "200", description = "Encontrada")
    @APIResponse(responseCode = "404", description = "Categoría no encontrada")
    public Uni<CategoriaResponse> obtenerPorId(
            @Parameter(description = "Id de la categoría", required = true) @PathParam("id") UUID id) {
        return acceso.exigirCategoria(id).chain(() -> categoriaService.obtenerPorId(id));
    }

    @GET
    @Path("/categorias")
    @Operation(summary = "Listar categorías", description = "Paginado y ordenable (`sort`: nombre, creadoEn); solo las de la empresa de la api-key. Filtros opcionales: tipo, activa y q (nombre o descripción).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<CategoriaResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("tipo") TipoCategoria tipo, @QueryParam("activa") Boolean activa,
            @QueryParam("q") String texto) {
        FiltroCategorias filtro = new FiltroCategorias(tokenPrincipal.getRuc(), tipo, activa, texto);
        return categoriaService.listarPaginado(paginaRequest.getPage(), paginaRequest.getLimit(), filtro,
                paginaRequest.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO));
    }
}
