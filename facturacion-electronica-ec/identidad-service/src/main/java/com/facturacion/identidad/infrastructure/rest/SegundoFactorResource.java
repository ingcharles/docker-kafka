package com.facturacion.identidad.infrastructure.rest;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.rest.Respuestas;
import com.facturacion.identidad.application.dto.AltaSegundoFactorResponse;
import com.facturacion.identidad.application.dto.PrepararSegundoFactorRequest;
import com.facturacion.identidad.application.dto.SesionSegundoFactorResponse;
import com.facturacion.identidad.application.dto.VerificarSegundoFactorRequest;
import com.facturacion.identidad.application.mapper.SegundoFactorResponseMapper;
import com.facturacion.identidad.application.service.SegundoFactorService;

/** Segundo paso del inicio de sesión. Sin autenticación: lo que identifica es el desafío que devolvió /usuarios/login. */
@Path("/usuarios/login/segundo-factor")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Segundo factor", description = "Código de un solo uso (TOTP) después de la contraseña")
public class SegundoFactorResource {

    private final SegundoFactorService service;
    private final SegundoFactorResponseMapper mapper;

    @Inject
    public SegundoFactorResource(SegundoFactorService service, SegundoFactorResponseMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @POST
    @Path("/alta")
    @Operation(summary = "Obtener el secreto para configurar la aplicación de autenticación",
        description = "Solo para una cuenta que todavía no la configuró (requiereAlta).")
    @APIResponse(responseCode = "200", description = "Secreto y código QR",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = AltaSegundoFactorResponse.class)))
    @APIResponse(responseCode = "401", description = "Desafío inválido o vencido")
    public Uni<Response> prepararAlta(@NotNull @Valid PrepararSegundoFactorRequest request) {
        return service.prepararAlta(request.desafio()).map(mapper::toResponse).map(Respuestas::actualizado);
    }

    @POST
    @Operation(summary = "Completar el inicio de sesión con el código",
        description = "Acepta el código de la aplicación o un código de recuperación (de un solo uso).")
    @APIResponse(responseCode = "200", description = "Token de sesión",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = SesionSegundoFactorResponse.class)))
    @APIResponse(responseCode = "401", description = "Código incorrecto o desafío inválido o vencido")
    @APIResponse(responseCode = "429", description = "Demasiados códigos sin éxito; ver Retry-After")
    public Uni<Response> verificar(@NotNull @Valid VerificarSegundoFactorRequest request) {
        return service.verificar(request.desafio(), request.codigo()).map(mapper::toResponse).map(Respuestas::actualizado);
    }
}
