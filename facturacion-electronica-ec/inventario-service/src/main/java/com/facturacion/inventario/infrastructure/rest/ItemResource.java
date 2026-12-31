package com.facturacion.inventario.infrastructure.rest;

import java.net.URI;
import java.time.LocalDate;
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
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.enums.SchemaType;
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
import com.facturacion.commons.time.FechasSri;
import com.facturacion.commons.time.RangoFechas;
import com.facturacion.inventario.application.dto.ActualizarItemRequest;
import com.facturacion.inventario.application.dto.CrearItemRequest;
import com.facturacion.inventario.application.dto.ExistenciaItemResponse;
import com.facturacion.inventario.application.dto.ItemResponse;
import com.facturacion.inventario.application.dto.MovimientoKardexResponse;
import com.facturacion.inventario.application.dto.RegistrarAjusteKardexRequest;
import com.facturacion.inventario.application.dto.RegistrarEntradaKardexRequest;
import com.facturacion.inventario.application.dto.RegistrarTraspasoRequest;
import com.facturacion.inventario.application.dto.TraspasoResponse;
import com.facturacion.inventario.application.service.ExistenciaItemService;
import com.facturacion.inventario.application.service.ItemService;
import com.facturacion.inventario.application.service.KardexService;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;
import com.facturacion.inventario.domain.model.vo.FiltroItems;
import com.facturacion.inventario.domain.model.vo.FiltroKardex;
import com.facturacion.inventario.infrastructure.security.AccesoEmpresa;

/**
 * Catálogo unificado de productos y servicios. Las operaciones sobre
 * existencias (kardex) viven aquí anidadas bajo {@code /items/{id}/kardex}
 * porque siempre pertenecen a un ítem concreto — nunca tiene sentido un
 * movimiento de kardex sin un ítem dueño.
 */
@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Ítems", description = "Catálogo de productos y servicios facturables, y su kardex de existencias")
@PermisoDeModulo("inventario")
public class ItemResource {

    private static final Set<String> CAMPOS_ORDENABLES_ITEMS = Set.of("descripcion", "codigoPrincipal", "precioUnitario",
        "cantidadDisponible", "creadoEn", "actualizadoEn");
    private static final Orden ORDEN_ITEMS_POR_DEFECTO = new Orden("creadoEn", false);
    private static final Set<String> CAMPOS_ORDENABLES_KARDEX = Set.of("creadoEn", "cantidad");
    private static final Orden ORDEN_KARDEX_POR_DEFECTO = new Orden("creadoEn", false);

    private final ItemService itemService;
    private final KardexService kardexService;
    private final ExistenciaItemService existenciaService;
    private final TokenPrincipal tokenPrincipal;
    private final AccesoEmpresa acceso;

    @Inject
    public ItemResource(ItemService itemService, KardexService kardexService,
            ExistenciaItemService existenciaService, TokenPrincipal tokenPrincipal, AccesoEmpresa acceso) {
        this.itemService = itemService;
        this.kardexService = kardexService;
        this.existenciaService = existenciaService;
        this.tokenPrincipal = tokenPrincipal;
        this.acceso = acceso;
    }

    @POST
    @Path("/items")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear un ítem (producto o servicio)",
        description = "Si es PRODUCTO y viene con cantidadInicial > 0, se registra de inmediato la primera entrada de kardex.")
    @APIResponse(responseCode = "201", description = "Ítem creado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ItemResponse.class)))
    @APIResponse(responseCode = "403", description = "La api-key no es del ruc del ítem")
    public Uni<Response> crear(@NotNull @Valid CrearItemRequest request, @Context UriInfo uriInfo) {
        tokenPrincipal.exigirEscritura();
        tokenPrincipal.exigirEmpresa(request.getRuc());
        return itemService.crear(request)
            .map(response -> {
                URI location = uriInfo.getAbsolutePathBuilder().path(response.getId().toString()).build();
                return Respuestas.creado(location, response);
            });
    }

    @PUT
    @Path("/items/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar un ítem", description = "No permite tocar existencias directamente — eso solo cambia vía kardex/reservas.")
    @APIResponse(responseCode = "200", description = "Actualizado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ItemResponse.class)))
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    public Uni<Response> actualizar(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @NotNull @Valid ActualizarItemRequest request) {
        return acceso.exigirItemEscritura(id).chain(() -> itemService.actualizar(id, request))
            .map(response -> Respuestas.actualizado(response));
    }

    @GET
    @Path("/items/{id}")
    @Operation(summary = "Obtener un ítem por id")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    public Uni<ItemResponse> obtenerPorId(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id) {
        return acceso.exigirItem(id).chain(() -> itemService.obtenerPorId(id));
    }

    @GET
    @Path("/items")
    @Operation(summary = "Listar ítems", description = "Paginado (`page`, `limit`) y ordenable (`sort=campo,asc|desc`; campos: descripcion, codigoPrincipal, precioUnitario, cantidadDisponible, creadoEn, actualizadoEn). "
        + "Filtros opcionales: tipo (PRODUCTO/SERVICIO), categoriaId, activo, stockBajo (productos en o bajo su stock mínimo) y q (descripción o códigos).")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<ItemResponse>> listar(@Valid @BeanParam PaginaRequest paginaRequest,
            @QueryParam("tipo") TipoItem tipo, @QueryParam("categoriaId") UUID categoriaId,
            @QueryParam("activo") Boolean activo, @QueryParam("stockBajo") Boolean stockBajo,
            @QueryParam("q") String texto, @QueryParam("ruc") String ruc) {
        // El listado es siempre de la empresa de la api-key; pedir el de otro RUC es un error, no un resultado vacío.
        if (ruc != null) {
            tokenPrincipal.exigirEmpresa(ruc);
        }
        FiltroItems filtro = new FiltroItems(tokenPrincipal.getRuc(), tipo, categoriaId, activo, stockBajo, texto);
        return itemService.listarPaginado(paginaRequest.getPage(), paginaRequest.getLimit(), filtro,
                paginaRequest.ordenar(CAMPOS_ORDENABLES_ITEMS, ORDEN_ITEMS_POR_DEFECTO));
    }

    @POST
    @Path("/items/{id}/kardex/entradas")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Registrar una entrada de kardex",
        description = "Compra o reposición de stock — recalcula el costo promedio ponderado. Solo válido para ítems PRODUCTO.")
    @APIResponse(responseCode = "201", description = "Movimiento registrado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = MovimientoKardexResponse.class)))
    @APIResponse(responseCode = "400", description = "El ítem no es un PRODUCTO")
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    public Uni<Response> registrarEntrada(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @NotNull @Valid RegistrarEntradaKardexRequest request) {
        return acceso.exigirItemEscritura(id).chain(() -> kardexService.registrarEntrada(id, request))
            .map(response -> Respuestas.creado(response));
    }

    @POST
    @Path("/items/{id}/kardex/ajustes")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Registrar un ajuste de kardex",
        description = "Corrección manual por conteo físico o merma — positivo suma al saldo, negativo lo resta.")
    @APIResponse(responseCode = "201", description = "Movimiento registrado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = MovimientoKardexResponse.class)))
    @APIResponse(responseCode = "400", description = "El ítem no es un PRODUCTO")
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    @APIResponse(responseCode = "409", description = "Stock insuficiente para un ajuste negativo")
    public Uni<Response> registrarAjuste(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @NotNull @Valid RegistrarAjusteKardexRequest request) {
        return acceso.exigirItemEscritura(id).chain(() -> kardexService.registrarAjuste(id, request))
            .map(response -> Respuestas.creado(response));
    }

    @POST
    @Path("/items/{id}/kardex/traspasos")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Traspasar existencia entre bodegas",
        description = "Mueve cantidad de una bodega a otra de la misma empresa al costo promedio de la de origen; el total del ítem no cambia. Deja una salida y una entrada de kardex.")
    @APIResponse(responseCode = "201", description = "Traspaso registrado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = TraspasoResponse.class)))
    @APIResponse(responseCode = "400", description = "Mismo origen y destino, bodega inactiva o el ítem no es un PRODUCTO")
    @APIResponse(responseCode = "404", description = "Ítem o bodega no encontrados")
    @APIResponse(responseCode = "409", description = "La bodega de origen no tiene suficiente existencia")
    public Uni<Response> registrarTraspaso(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @NotNull @Valid RegistrarTraspasoRequest request) {
        return acceso.exigirItemEscritura(id).chain(() -> kardexService.registrarTraspaso(id, request))
            .map(response -> Respuestas.creado(response));
    }

    @GET
    @Path("/items/{id}/existencias")
    @Operation(summary = "Existencias de un ítem por bodega", description = "Disponible y reservado en cada bodega de la empresa que tiene el ítem; la principal va primero.")
    @APIResponse(responseCode = "200", description = "Existencias",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ExistenciaItemResponse.class, type = SchemaType.ARRAY)))
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    public Uni<List<ExistenciaItemResponse>> listarExistencias(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id) {
        return acceso.exigirItem(id).chain(() -> existenciaService.listarPorItem(id));
    }

    @GET
    @Path("/items/{id}/kardex")
    @Operation(summary = "Listar los movimientos de kardex de un ítem", description = "Paginado y ordenable (`sort`: creadoEn, cantidad; por defecto los más recientes primero). Filtros opcionales: bodegaId, tipoMovimiento, desde y hasta (yyyy-MM-dd, ambas incluidas).")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<MovimientoKardexResponse>> listarKardex(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @QueryParam("bodegaId") UUID bodegaId, @QueryParam("tipoMovimiento") TipoMovimientoKardex tipoMovimiento, @QueryParam("desde") LocalDate desde,
            @QueryParam("hasta") LocalDate hasta, @Valid @BeanParam PaginaRequest paginaRequest) {
        RangoFechas.exigirOrdenado(desde, hasta);
        FiltroKardex filtro = new FiltroKardex(id, bodegaId, tipoMovimiento, desde == null ? null : FechasSri.obtenerInicioDelDia(desde),
            hasta == null ? null : FechasSri.obtenerInicioDelDia(hasta.plusDays(1)));
        return acceso.exigirItem(id)
            .chain(() -> kardexService.listarMovimientos(filtro, paginaRequest.getPage(), paginaRequest.getLimit(),
                paginaRequest.ordenar(CAMPOS_ORDENABLES_KARDEX, ORDEN_KARDEX_POR_DEFECTO)));
    }
}
