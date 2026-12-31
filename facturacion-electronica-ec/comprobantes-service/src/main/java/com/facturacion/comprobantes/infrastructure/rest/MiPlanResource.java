package com.facturacion.comprobantes.infrastructure.rest;

import java.util.List;

import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.security.TokenPrincipal;
import com.facturacion.comprobantes.application.dto.SuscripcionResponse;
import com.facturacion.comprobantes.application.service.SuscripcionService;

/** El plan de la empresa de la api-key, para ver cuánto le queda. */
@Path("/mi-plan")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Planes y suscripciones")
public class MiPlanResource {

    private final SuscripcionService service;
    private final TokenPrincipal tokenPrincipal;

    @Inject
    public MiPlanResource(SuscripcionService service, TokenPrincipal tokenPrincipal) {
        this.service = service;
        this.tokenPrincipal = tokenPrincipal;
    }

    @GET
    @Operation(summary = "Planes vigentes de la empresa", description = "Incluye los que aún no empiezan.")
    public Uni<List<SuscripcionResponse>> listar() {
        return service.listarVigentes(tokenPrincipal.getRuc(), tokenPrincipal.getEstablecimiento());
    }
}
