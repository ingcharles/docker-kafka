package com.facturacion.commons.security;

import java.util.List;

import org.eclipse.microprofile.openapi.OASFactory;
import org.eclipse.microprofile.openapi.OASFilter;
import org.eclipse.microprofile.openapi.models.Components;
import org.eclipse.microprofile.openapi.models.OpenAPI;
import org.eclipse.microprofile.openapi.models.Operation;
import org.eclipse.microprofile.openapi.models.PathItem;
import org.eclipse.microprofile.openapi.models.media.Schema;
import org.eclipse.microprofile.openapi.models.responses.APIResponse;
import org.eclipse.microprofile.openapi.models.responses.APIResponses;
import org.eclipse.microprofile.openapi.models.security.SecurityRequirement;
import org.eclipse.microprofile.openapi.models.security.SecurityScheme;

/**
 * {@link ApiKeyAuthFilter} es un {@code ContainerRequestFilter} global sin ninguna anotación que SmallRye OpenAPI
 * reconozca automáticamente (no {@code @RolesAllowed}, no {@code @Authenticated} de Quarkus Security) — sin este
 * filtro, ningún endpoint queda marcado con {@code security} en el documento OpenAPI generado, y el botón Authorize
 * de Swagger UI nunca adjunta el token a ninguna llamada (bug real, no cosmético). En vez de anotar cada Resource
 * uno por uno, este filtro aplica el requisito de forma global a cualquier operación que todavía no declare su
 * propio {@code security} (registrado vía {@code mp.openapi.filter}).
 * <p>
 * Además declara el esquema {@value #ESQUEMA_ERROR} (el cuerpo de TODA respuesta de error, ver
 * {@code ApiErrorResponse}) y lo asocia como respuesta {@code default} de cada operación que no declare la suya, para
 * que los clientes generados (el frontend) tipen los errores con su código de catálogo.
 */
public class RequisitoSeguridadOpenApiFilter implements OASFilter {

    static final String ESQUEMA_ERROR = "ApiErrorResponse";
    /** Esquema de seguridad de los endpoints {@link SoloSuperAdmin} (se usa con @SecurityRequirement en el recurso). */
    public static final String ESQUEMA_SUPER_ADMIN = "super-admin";
    private static final String REFERENCIA_ESQUEMA = "#/components/schemas/" + ESQUEMA_ERROR;
    private static final String TIPO_CONTENIDO = "application/json";
    private static final String DESCRIPCION_ERROR =
        "Error: el campo `codigo` es estable (ver CATALOGO_ERRORES.md) y `message` es el texto para el usuario.";

    @Override
    public void filterOpenAPI(OpenAPI openAPI) {
        declararEsquemaDeError(openAPI);
        if (openAPI.getPaths() == null) {
            return;
        }
        SecurityRequirement requisito = OASFactory.createSecurityRequirement().addScheme("api-key");
        for (PathItem pathItem : openAPI.getPaths().getPathItems().values()) {
            for (Operation operacion : List.of(nullSeguro(pathItem.getGET()), nullSeguro(pathItem.getPUT()),
                    nullSeguro(pathItem.getPOST()), nullSeguro(pathItem.getDELETE()), nullSeguro(pathItem.getOPTIONS()),
                    nullSeguro(pathItem.getHEAD()), nullSeguro(pathItem.getPATCH()), nullSeguro(pathItem.getTRACE()))) {
                aplicarSiFalta(operacion, requisito);
            }
        }
    }

    /** {@code List.of} no admite null: una operación ausente se representa con una vacía que se ignora. */
    private static Operation nullSeguro(Operation operacion) {
        return operacion == null ? SIN_OPERACION : operacion;
    }

    private static final Operation SIN_OPERACION = OASFactory.createOperation();

    private void aplicarSiFalta(Operation operacion, SecurityRequirement requisito) {
        if (operacion == SIN_OPERACION) {
            return;
        }
        if (operacion.getSecurity() == null) {
            operacion.setSecurity(List.of(requisito));
        }
        if (operacion.getResponses() == null) {
            operacion.setResponses(OASFactory.createAPIResponses());
        }
        APIResponses respuestas = operacion.getResponses();
        if (respuestas.getDefaultValue() == null) {
            respuestas.setDefaultValue(respuestaDeError());
        }
    }

    private static APIResponse respuestaDeError() {
        return OASFactory.createAPIResponse().description(DESCRIPCION_ERROR).content(OASFactory.createContent()
            .addMediaType(TIPO_CONTENIDO, OASFactory.createMediaType()
                .schema(OASFactory.createSchema().ref(REFERENCIA_ESQUEMA))));
    }

    private static Schema crearEsquema(Schema.SchemaType tipo) {
        return OASFactory.createSchema().type(List.of(tipo));
    }

    private static void declararEsquemaDeError(OpenAPI openAPI) {
        Components componentes = openAPI.getComponents();
        if (componentes == null) {
            componentes = OASFactory.createComponents();
            openAPI.setComponents(componentes);
        }
        if (componentes.getSecuritySchemes() == null || !componentes.getSecuritySchemes().containsKey(ESQUEMA_SUPER_ADMIN)) {
            componentes.addSecurityScheme(ESQUEMA_SUPER_ADMIN, OASFactory.createSecurityScheme()
                .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")
                .description("Token de super administrador de la plataforma (POST /usuarios/me/token-plataforma en identidad)."));
        }
        if (componentes.getSchemas() != null && componentes.getSchemas().containsKey(ESQUEMA_ERROR)) {
            return;
        }
        Schema esquema = OASFactory.createSchema().type(List.of(Schema.SchemaType.OBJECT))
            .addProperty("timestamp", crearEsquema(Schema.SchemaType.STRING).format("date-time"))
            .addProperty("status", crearEsquema(Schema.SchemaType.INTEGER))
            .addProperty("error", crearEsquema(Schema.SchemaType.STRING))
            .addProperty("message", crearEsquema(Schema.SchemaType.STRING))
            .addProperty("codigo", crearEsquema(Schema.SchemaType.STRING)
                .description("Código estable del catálogo de errores; puede faltar en errores del framework."))
            .addProperty("details", crearEsquema(Schema.SchemaType.ARRAY).items(crearEsquema(Schema.SchemaType.STRING)));
        componentes.addSchema(ESQUEMA_ERROR, esquema);
    }
}
