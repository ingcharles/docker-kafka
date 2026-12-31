package com.facturacion.comprobantes;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.fail;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutionException;

import jakarta.inject.Inject;

import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringSerializer;
import org.eclipse.microprofile.config.ConfigProvider;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;
import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.common.ResourceArg;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.path.json.JsonPath;
import io.restassured.response.ValidatableResponse;

import com.facturacion.commons.integracion.EntornoDeIntegracion;
import com.facturacion.commons.security.JwtVerificador;

/** Los planes de punta a punta: venta, pago, factura, descuento, renovación adelantada, rechazo y devolución. */
@QuarkusTest
@TestProfile(PlanesIT.ConPlanes.class)
@QuarkusTestResource(value = EntornoDeIntegracion.class, initArgs = @ResourceArg(name = "prefijo", value = "COMPROBANTES"))
class PlanesIT {

    public static class ConPlanes implements QuarkusTestProfile {

        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("comprobantes.planes.habilitado", "true");
        }
    }

    private static final String RUC_PLATAFORMA = "1791111111001";
    private static final String RUC_CLIENTE = "1790000000001";
    private static final String TEMA_COMANDOS = "facturacion.comprobante.comandos.v1";
    private static final Duration ESPERA = Duration.ofSeconds(30);

    @Inject
    Flyway flyway;

    private static String contratar(String token) {
        return enviar(token, "/suscripciones", Map.of("ruc", RUC_CLIENTE, "planCodigo", "PRUEBA", "compradorRazonSocial",
            "Cliente de prueba")).statusCode(201).extract().jsonPath().getString("id");
    }

    private static Map<String, Object> pagar(String token, String suscripcionId, String valor) {
        return enviar(token, "/suscripciones/" + suscripcionId + "/pagos", Map.of("formaPago", "20", "valor", valor))
            .statusCode(200).extract().jsonPath().getMap("$");
    }

    private static ValidatableResponse emitir(String token) {
        return emitirComo(token, RUC_CLIENTE);
    }

    private static ValidatableResponse emitirComo(String token, String ruc) {
        return enviar(token, "/facturas", Map.of("empresa", armarEmpresa(ruc), "compradorTipoIdentificacion", "07",
            "compradorIdentificacion", "9999999999999", "compradorRazonSocial", "CONSUMIDOR FINAL",
            "detalles", List.of(Map.of("codigoPrincipal", "A1", "descripcion", "Producto", "cantidad", 1, "precioUnitario", 1,
                "impuestos", List.of(Map.of("codigo", "2", "codigoPorcentaje", "4"))))));
    }

    private static List<Map<String, Object>> consultarMiPlan(String token) {
        return given().auth().oauth2(token).when().get("/mi-plan").then().statusCode(200).extract().jsonPath().getList("$");
    }

    private static ValidatableResponse enviar(String token, String ruta, Object cuerpo) {
        return given().auth().oauth2(token).contentType(ContentType.JSON).body(cuerpo).when().post(ruta).then();
    }

    private static Map<String, Object> armarEmpresa(String ruc) {
        return Map.of("ruc", ruc, "razonSocial", "Empresa " + ruc, "direccionMatriz", "Quito", "ambiente", "PRUEBAS",
            "establecimiento", "001", "puntoEmision", "001");
    }

    /** El comando que manda el orquestador cuando la firma falla: final sin autorizar. */
    private static void rechazarPorFirma(UUID comprobanteId) throws InterruptedException, ExecutionException {
        String comando = "{\"eventId\":\"%s\",\"comprobanteId\":\"%s\",\"tipoComando\":\"MARCAR_FIRMA_FALLIDA\",\"motivo\":\"prueba\",\"occurredAt\":\"%s\"}"
            .formatted(UUID.randomUUID(), comprobanteId, Instant.now());
        Map<String, Object> propiedades = Map.of("bootstrap.servers",
            ConfigProvider.getConfig().getValue("KAFKA_BOOTSTRAP_SERVERS", String.class));
        try (KafkaProducer<String, String> productor = new KafkaProducer<>(propiedades, new StringSerializer(),
                new StringSerializer())) {
            productor.send(new ProducerRecord<>(TEMA_COMANDOS, comprobanteId.toString(), comando)).get();
        }
    }

    private static void esperarCupoDevuelto(String token, String suscripcionId) throws InterruptedException {
        Instant limite = Instant.now().plus(ESPERA);
        while (Instant.now().isBefore(limite)) {
            if (consultarMiPlan(token).stream().anyMatch(plan -> suscripcionId.equals(plan.get("id"))
                    && Integer.valueOf(0).equals(plan.get("consumidos")))) {
                return;
            }
            Thread.sleep(500);
        }
        fail("El cupo no se devolvió");
    }

    private void registrarPuntosDeEmision() throws SQLException {
        try (Connection conexion = flyway.getConfiguration().getDataSource().getConnection();
                Statement sentencia = conexion.createStatement()) {
            for (String ruc : List.of(RUC_PLATAFORMA, RUC_CLIENTE)) {
                sentencia.executeUpdate("insert into comprobantes.establecimiento_local (ruc, codigo, activo, actualizado_en) "
                    + "values ('" + ruc + "', '001', true, now())");
                sentencia.executeUpdate("insert into comprobantes.punto_emision_local (ruc, establecimiento_codigo, codigo, activo, "
                    + "actualizado_en) values ('" + ruc + "', '001', '001', true, now())");
            }
        }
    }

    private static String firmar(JwtBuilder constructor) throws GeneralSecurityException {
        String clave = ConfigProvider.getConfig().getValue("IDENTIDAD_JWT_CLAVE_PRIVADA", String.class);
        PrivateKey privada = KeyFactory.getInstance("Ed25519")
            .generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(clave)));
        return constructor.issuer(JwtVerificador.EMISOR).subject(UUID.randomUUID().toString())
            .expiration(Date.from(Instant.now().plusSeconds(600))).signWith(privada).compact();
    }

    @Test
    void testDeberiaControlarLaEmisionSegunElPlanPagado() throws Exception {
        RestAssured.enableLoggingOfRequestAndResponseIfValidationFails();
        registrarPuntosDeEmision();
        String plataforma = firmar(Jwts.builder().claim("tipo", "super_admin"));
        String cliente = firmar(Jwts.builder().claim("tipo", "api_key").claim("ruc", RUC_CLIENTE).claim("rol", "ADMIN")
            .id(UUID.randomUUID().toString()));

        emitir(cliente).statusCode(402);

        // Los establecimientos activos son los que se pueden elegir; uno que no existe se rechaza.
        assertEquals(List.of("001"), given().auth().oauth2(plataforma).queryParam("ruc", RUC_CLIENTE)
            .when().get("/suscripciones/establecimientos").then().statusCode(200).extract().jsonPath().getList("$"));

        // La tarifa de IVA del plan tiene que ser una vigente del catálogo.
        enviar(plataforma, "/catalogos/plan", Map.of("codigo", "PRUEBA", "descripcion", "Plan de prueba", "categoria", "Pruebas",
            "periodicidad", "MENSUAL", "comprobantes_incluidos", 1, "precio", 10, "iva_codigo_porcentaje", "99"))
            .statusCode(400);
        enviar(plataforma, "/catalogos/plan", Map.of("codigo", "PRUEBA", "descripcion", "Plan de prueba", "categoria", "Pruebas",
            "periodicidad", "MENSUAL", "comprobantes_incluidos", 1, "precio", 10, "iva_codigo_porcentaje", "4"))
            .statusCode(201);
        given().auth().oauth2(plataforma).contentType(ContentType.JSON).body(armarEmpresa(RUC_PLATAFORMA))
            .when().put("/suscripciones/emisor").then().statusCode(200);

        enviar(plataforma, "/suscripciones", Map.of("ruc", RUC_CLIENTE, "establecimiento", "009", "planCodigo", "PRUEBA",
            "compradorRazonSocial", "Cliente de prueba")).statusCode(400);

        String primera = contratar(plataforma);
        Map<String, Object> pagada = pagar(plataforma, primera, "11.50");
        assertEquals("ACTIVA", pagada.get("estado"));
        assertNotNull(pagada.get("facturaId"));
        String renovacion = contratar(plataforma);
        Map<String, Object> renovada = pagar(plataforma, renovacion, "11.50");

        JsonPath primeraEmision = emitir(cliente).statusCode(201).extract().jsonPath();
        String comprobanteId = primeraEmision.getString("id");
        // Se acabó el cupo en curso: la renovación, programada para después, se adelanta a hoy.
        String segunda = emitir(cliente).statusCode(201).extract().jsonPath().getString("secuencial");
        emitir(cliente).statusCode(402);

        List<Map<String, Object>> planes = consultarMiPlan(cliente);
        assertEquals(List.of(1, 1), planes.stream().map(plan -> plan.get("consumidos")).toList());
        Map<String, Object> adelantada = planes.stream().filter(plan -> renovacion.equals(plan.get("id"))).findFirst()
            .orElseThrow();
        assertEquals(pagada.get("vigenteDesde"), adelantada.get("vigenteDesde"));
        assertEquals(false, renovada.get("vigenteDesde").equals(adelantada.get("vigenteDesde")));

        rechazarPorFirma(UUID.fromString(comprobanteId));
        esperarCupoDevuelto(cliente, primera);
        String tercera = emitir(cliente).statusCode(201).extract().jsonPath().getString("secuencial");
        // El rechazo por falta de cupo no quemó ningún secuencial.
        assertEquals(Long.parseLong(segunda) + 1, Long.parseLong(tercera));

        given().auth().oauth2(plataforma).queryParam("ruc", RUC_CLIENTE).queryParam("estado", "ACTIVA")
            .when().get("/suscripciones").then().statusCode(200);
        given().auth().oauth2(plataforma).when().get("/suscripciones/" + primera + "/pagos").then().statusCode(200);
        given().auth().oauth2(plataforma).when().get("/suscripciones/" + UUID.randomUUID() + "/pagos").then().statusCode(404);
        given().auth().oauth2(plataforma).when().post("/suscripciones/" + primera + "/anulacion").then().statusCode(200);

        // La empresa que factura también puede suscribirse: la factura de su cobro no gasta cupo y lo que emite después sí.
        String propia = enviar(plataforma, "/suscripciones", Map.of("ruc", RUC_PLATAFORMA, "planCodigo", "PRUEBA",
            "compradorRazonSocial", "La plataforma")).statusCode(201).extract().jsonPath().getString("id");
        pagar(plataforma, propia, "11.50");
        String tokenPropio = firmar(Jwts.builder().claim("tipo", "api_key").claim("ruc", RUC_PLATAFORMA).claim("rol", "ADMIN")
            .id(UUID.randomUUID().toString()));
        assertEquals(0, consultarMiPlan(tokenPropio).get(0).get("consumidos"));
        emitirComo(tokenPropio, RUC_PLATAFORMA).statusCode(201);
        assertEquals(1, consultarMiPlan(tokenPropio).get(0).get("consumidos"));
    }
}
