package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.eclipse.microprofile.openapi.OASFactory;
import org.eclipse.microprofile.openapi.models.OpenAPI;
import org.eclipse.microprofile.openapi.models.Operation;
import org.junit.jupiter.api.Test;

class RequisitoSeguridadOpenApiFilterTest {

    private final RequisitoSeguridadOpenApiFilter filtro = new RequisitoSeguridadOpenApiFilter();

    private static OpenAPI documentoCon(Operation operacion) {
        return OASFactory.createOpenAPI().paths(OASFactory.createPaths()
            .addPathItem("/x", OASFactory.createPathItem().GET(operacion)));
    }

    @Test
    void testDeberiaDeclararElEsquemaDeErrorYUsarloComoRespuestaPorDefecto() {
        Operation operacion = OASFactory.createOperation();
        OpenAPI documento = documentoCon(operacion);

        filtro.filterOpenAPI(documento);

        assertTrue(documento.getComponents().getSchemas().containsKey("ApiErrorResponse"));
        assertTrue(documento.getComponents().getSchemas().get("ApiErrorResponse").getProperties().containsKey("codigo"));
        assertNotNull(operacion.getResponses().getDefaultValue());
        assertEquals(1, operacion.getSecurity().size());
    }

    @Test
    void testDeberiaRespetarLaSeguridadYLaRespuestaPorDefectoQueYaDeclaraLaOperacion() {
        Operation operacion = OASFactory.createOperation()
            .addSecurityRequirement(OASFactory.createSecurityRequirement().addScheme("super-admin"))
            .responses(OASFactory.createAPIResponses().defaultValue(OASFactory.createAPIResponse().description("propia")));

        filtro.filterOpenAPI(documentoCon(operacion));

        assertTrue(operacion.getSecurity().get(0).hasScheme("super-admin"));
        assertEquals("propia", operacion.getResponses().getDefaultValue().getDescription());
    }

    @Test
    void testDeberiaTolerarUnDocumentoSinRutas() {
        OpenAPI documento = OASFactory.createOpenAPI();

        filtro.filterOpenAPI(documento);

        assertNull(documento.getPaths());
        assertTrue(documento.getComponents().getSchemas().containsKey("ApiErrorResponse"));
    }
}
