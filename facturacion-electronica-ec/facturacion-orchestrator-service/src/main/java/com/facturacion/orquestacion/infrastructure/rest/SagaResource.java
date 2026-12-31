package com.facturacion.orquestacion.infrastructure.rest;

import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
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
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermisoDeModulo;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.commons.time.RangoFechas;
import com.facturacion.orquestacion.application.dto.ReenvioMasivoResponse;
import com.facturacion.orquestacion.application.dto.SagaResponse;
import com.facturacion.orquestacion.application.service.ConsultaSagaService;
import com.facturacion.orquestacion.application.service.OrquestadorSagaService;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.domain.model.vo.FiltroSagas;

/**
 * Superficie de operación/observabilidad de la saga — permite leer la
 * máquina de estados y la línea de tiempo de cualquier comprobante, y
 * reenviar manualmente el último comando de una saga atascada si una caída
 * de algún servicio se "tragó" el mensaje.
 */
@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Sagas", description = "Instancias de saga — máquina de estados + línea de tiempo del flujo crear→firmar→enviar→autorizar→notificar")
@PermisoDeModulo("consulta-comprobantes")
public class SagaResource {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("createdAt", "updatedAt", "state", "reintentos");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("createdAt", false);

    private final ConsultaSagaService consultaSagaService;
    private final OrquestadorSagaService orquestadorSagaService;
    private final TokenPrincipal tokenPrincipal;
    private final LimitadorDeUso limitador;

    @Inject
    public SagaResource(ConsultaSagaService consultaSagaService, OrquestadorSagaService orquestadorSagaService,
            TokenPrincipal tokenPrincipal, LimitadorDeUso limitador) {
        this.consultaSagaService = consultaSagaService;
        this.orquestadorSagaService = orquestadorSagaService;
        this.tokenPrincipal = tokenPrincipal;
        this.limitador = limitador;
    }

    @GET
    @Path("/{comprobanteId}")
    @Operation(summary = "Estado y línea de tiempo de la saga de un comprobante")
    @APIResponse(responseCode = "200", description = "Encontrada")
    @APIResponse(responseCode = "404", description = "No hay saga para ese comprobante")
    public Uni<SagaResponse> getByComprobanteId(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("comprobanteId") UUID comprobanteId) {
        return consultaSagaService.getByComprobanteId(comprobanteId, tokenPrincipal.getRuc());
    }

    @GET
    @Operation(summary = "Listar sagas", description = "Paginado y ordenable (`sort`: createdAt, updatedAt, state, reintentos; por defecto las más recientes). Filtros opcionales: state, desde y hasta (fecha de creación, yyyy-MM-dd, ambas incluidas) y claveAcceso (empieza con). Solo las sagas de la empresa de la api-key.")
    @APIResponse(responseCode = "200", description = "Listado")
    @APIResponse(responseCode = "400", description = "Campo de orden no permitido")
    public Uni<PaginadoResponse<SagaResponse>> list(@Valid @BeanParam PaginaRequest paginaRequest, @QueryParam("state") EstadoSaga state,
            @QueryParam("desde") LocalDate desde, @QueryParam("hasta") LocalDate hasta,
            @QueryParam("claveAcceso") String claveAcceso) {
        RangoFechas.exigirOrdenado(desde, hasta);
        FiltroSagas filtro = new FiltroSagas(tokenPrincipal.getRuc(), state,
            desde == null ? null : FechasSri.obtenerInicioDelDia(desde),
            hasta == null ? null : FechasSri.obtenerInicioDelDia(hasta.plusDays(1)), claveAcceso);
        return consultaSagaService.listPaged(paginaRequest.getPage(), paginaRequest.getLimit(), filtro,
                paginaRequest.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO));
    }

    // Escribir en las sagas (reintentar, reenviar correos) es del módulo operaciones; consultarlas sigue siendo de consulta-comprobantes.
    @PermisoDeModulo("operaciones")
    @POST
    @Path("/{comprobanteId}/retry")
    @Operation(summary = "Reenviar el último comando de una saga atascada",
        description = "Herramienta de recuperación: vuelve a publicar el payload exacto del último comando "
            + "saliente (con el mismo eventId incrustado), para que la idempotencia del servicio destino "
            + "decida si es un reintento genuino o si no hace falta nada.")
    @APIResponse(responseCode = "202", description = "Reintento aceptado")
    @APIResponse(responseCode = "404", description = "No hay saga para ese comprobante")
    public Uni<Response> reintentar(
            @Parameter(description = "Id del comprobante", required = true) @PathParam("comprobanteId") UUID comprobanteId) {
        tokenPrincipal.exigirEscritura();
        return consultaSagaService.getByComprobanteId(comprobanteId, tokenPrincipal.getRuc())
            .chain(() -> orquestadorSagaService.reintentarUltimoComando(comprobanteId))
            .map(resultadoVacio -> Respuestas.aceptado());
    }

    @PermisoDeModulo("operaciones")
    @POST
    @Path("/reenviar-notificaciones")
    @Operation(summary = "Reenviar en masa los correos fallidos",
        description = "Reenvía el correo de las sagas de la empresa que están en NOTIFICACION_FALLIDA, hasta `limite` "
            + "por llamada (las demás se reenvían en la siguiente). Es asíncrono: cada una pasa a NOTIFICADO si el "
            + "envío sale bien, o vuelve a NOTIFICACION_FALLIDA con el motivo nuevo.")
    @APIResponse(responseCode = "202", description = "Cuántas sagas se mandaron a reenviar",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ReenvioMasivoResponse.class)))
    public Uni<Response> reenviarNotificaciones(
            @Parameter(description = "Máximo de correos por llamada (1 a 500)")
            @QueryParam("limite") @DefaultValue("100") @Min(1) @Max(500) int limite) {
        tokenPrincipal.exigirEscritura();
        return limitador.exigir(OperacionLimitada.REENVIO_CORREO, tokenPrincipal.getUsuarioId(), tokenPrincipal.getRuc())
            .chain(() -> orquestadorSagaService.reenviarNotificacionesFallidas(tokenPrincipal.getRuc(), limite))
            .map(solicitados -> Respuestas.aceptado(new ReenvioMasivoResponse(solicitados)));
    }
}
