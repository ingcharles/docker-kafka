package com.facturacion.inventario.infrastructure.rest;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.security.PermisoDeLectura;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.inventario.application.dto.MovimientoResumenResponse;
import com.facturacion.inventario.application.dto.SalidaItemResponse;
import com.facturacion.inventario.application.dto.ValoracionInventarioResponse;
import com.facturacion.inventario.application.service.ReporteInventarioService;
import com.facturacion.inventario.shared.error.CodigoError;

/**
 * Reportes de inventario de la empresa de la api-key (solo lectura): valoración, movimientos y salidas por producto. Los
 * días son de Ecuador y {@code hasta} es el último día incluido.
 */
@Path("/reportes")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Reportes", description = "Valoración del inventario, movimientos de kardex y productos con más salidas")
public class ReporteInventarioResource {

    /** Módulo de permisos de los reportes de inventario (V35 de identidad). */
    public static final String MODULO_INVENTARIO = "reportes-inventario";

    /** Rango máximo de un reporte, en días. */
    static final int DIAS_MAXIMOS = 366;

    private final ReporteInventarioService service;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public ReporteInventarioResource(ReporteInventarioService service, TokenPrincipal tokenPrincipal) {
        this.service = service;
        this.tokenPrincipal = tokenPrincipal;
    }

    @GET
    @Path("/valoracion")
    @PermisoDeLectura(MODULO_INVENTARIO)
    @Operation(summary = "Valoración del inventario",
        description = "Valor de los productos activos (existencia por el costo promedio vigente del kardex): el total de la empresa y una página de productos de mayor a menor valor (`page`, `limit`).")
    @APIResponse(responseCode = "200", description = "Valoración")
    public Uni<ValoracionInventarioResponse> valorar(@Valid @BeanParam PaginaRequest pagina) {
        return service.valorar(tokenPrincipal.getRuc(), pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/movimientos")
    @PermisoDeLectura(MODULO_INVENTARIO)
    @Operation(summary = "Movimientos de kardex por tipo",
        description = "Cuántos movimientos hubo en el período por tipo (ENTRADA, SALIDA, AJUSTE_POSITIVO, AJUSTE_NEGATIVO), con unidades y valor. `desde` y `hasta` (yyyy-MM-dd) obligatorios, máximo 366 días. Paginado (`page`, `limit`).")
    @APIResponse(responseCode = "200", description = "Resumen por tipo")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<MovimientoResumenResponse>> resumirMovimientos(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @Valid @BeanParam PaginaRequest pagina) {
        validarRango(desde, hasta);
        return service.resumirMovimientos(tokenPrincipal.getRuc(), FechasSri.obtenerInicioDelDia(desde),
            FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), pagina.getPage(), pagina.getLimit());
    }

    @GET
    @Path("/salidas")
    @PermisoDeLectura(MODULO_INVENTARIO)
    @Operation(summary = "Productos con más salidas",
        description = "Los productos que más salieron de bodega en el período (ventas), de mayor a menor cantidad: los de más rotación. Paginado (`page`, `limit`).")
    @APIResponse(responseCode = "200", description = "Ranking")
    @APIResponse(responseCode = "400", description = "Rango de fechas inválido")
    public Uni<PaginadoResponse<SalidaItemResponse>> listarSalidas(@QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @Valid @BeanParam PaginaRequest pagina) {
        validarRango(desde, hasta);
        return service.listarSalidas(tokenPrincipal.getRuc(), FechasSri.obtenerInicioDelDia(desde),
            FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), pagina.getPage(), pagina.getLimit());
    }

    public static void validarRango(LocalDate desde, LocalDate hasta) {
        if (desde == null || hasta == null || hasta.isBefore(desde) || ChronoUnit.DAYS.between(desde, hasta) >= DIAS_MAXIMOS) {
            throw new ErrorNegocioException(CodigoError.REPORTE_RANGO_INVALIDO, desde, hasta, DIAS_MAXIMOS);
        }
    }
}
