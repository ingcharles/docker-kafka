package com.facturacion.sri.infrastructure.rest;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import jakarta.inject.Inject;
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

import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermisoDeModulo;
import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.sri.application.dto.EnvioSriResponse;
import com.facturacion.sri.application.service.SriConectorService;
import com.facturacion.sri.domain.model.entity.EnvioSri;

/**
 * Superficie de observabilidad — ver el estado del envío/autorización de un
 * comprobante ante el SRI. El estado lo cambian {@code EnviarComprobanteCommandConsumer} y
 * {@code AutorizacionPoller}; la única escritura de aquí es reabrir la consulta de un envío en ERROR_CONSULTA.
 */
@Path("")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Envíos SRI", description = "Estado del envío/autorización de un comprobante ante el SRI real")
@PermisoDeModulo("consulta-comprobantes")
public class EnvioSriResource {

    private final SriConectorService sriConectorService;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public EnvioSriResource(SriConectorService sriConectorService, TokenPrincipal tokenPrincipal) {
        this.sriConectorService = sriConectorService;
        this.tokenPrincipal = tokenPrincipal;
    }

    @GET
    @Path("/envios/comprobante/{comprobanteId}")
    @Operation(summary = "Estado del envío al SRI de un comprobante, por su id en comprobantes-service")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "Todavía no se envió (o nunca se enviará) este comprobante al SRI")
    public Uni<EnvioSriResponse> obtenerPorComprobanteId(
            @Parameter(description = "Id del comprobante en comprobantes-service", required = true)
            @PathParam("comprobanteId") UUID comprobanteId) {
        return sriConectorService.obtenerPorComprobanteId(comprobanteId, tokenPrincipal.getRuc());
    }

    @GET
    @Path("/envios/clave/{claveAcceso}")
    @Operation(summary = "Estado del envío al SRI, por clave de acceso")
    @APIResponse(responseCode = "200", description = "Encontrado")
    @APIResponse(responseCode = "404", description = "No existe un envío con esa clave de acceso")
    public Uni<EnvioSriResponse> obtenerPorClaveAcceso(
            @Parameter(description = "Clave de acceso de 49 dígitos", required = true)
            @PathParam("claveAcceso") String claveAcceso) {
        return sriConectorService.obtenerPorClaveAcceso(claveAcceso, tokenPrincipal.getRuc());
    }

    @POST
    @Path("/envios/comprobante/{comprobanteId}/reabrir-consulta")
    @Operation(summary = "Reabrir la consulta de autorización de un envío que agotó sus intentos",
        description = "Solo para envíos en ERROR_CONSULTA: vuelven a RECIBIDO con los intentos en cero y el poller los retoma. No reenvía el comprobante a Recepción.")
    @APIResponse(responseCode = "200", description = "Consulta reabierta; devuelve el envío",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = EnvioSriResponse.class)))
    @APIResponse(responseCode = "404", description = "No hay un envío de este comprobante")
    @APIResponse(responseCode = "409", description = "El envío no está en ERROR_CONSULTA")
    public Uni<Response> reabrirConsulta(
            @Parameter(description = "Id del comprobante en comprobantes-service", required = true)
            @PathParam("comprobanteId") UUID comprobanteId) {
        tokenPrincipal.exigirEscritura();
        return sriConectorService.reabrirConsulta(comprobanteId, tokenPrincipal.getRuc())
            .map(Respuestas::actualizado);
    }

    @GET
    @Path("/envios/comprobante/{comprobanteId}/xml")
    @Produces(MediaType.APPLICATION_XML)
    @Operation(summary = "Descargar el XML asociado a este envío",
        description = "tipo=firmado (lo que se mandó a Recepción) o autorizado (el bloque <autorizacion> completo devuelto por el SRI, no solo el comprobante) — 404 si esa etapa todavía no ocurrió.")
    @APIResponse(responseCode = "200", description = "El XML de esa etapa")
    @APIResponse(responseCode = "404", description = "No encontrado, o esa etapa todavía no ocurrió")
    public Uni<Response> obtenerXml(
            @Parameter(description = "Id del comprobante en comprobantes-service", required = true)
            @PathParam("comprobanteId") UUID comprobanteId,
            @Parameter(description = "firmado | autorizado")
            @QueryParam("tipo") @DefaultValue("firmado") String tipo) {
        return sriConectorService.obtenerDominioPorComprobanteId(comprobanteId, tokenPrincipal.getRuc()).map((EnvioSri envio) -> {
            String xml = "autorizado".equals(tipo) ? envio.getXmlAutorizado() : envio.getXmlFirmado();
            if (xml == null) {
                return Response.status(Response.Status.NOT_FOUND).build();
            }
            return Response.ok(xml.getBytes(StandardCharsets.UTF_8)).build();
        });
    }
}
