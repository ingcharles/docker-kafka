package com.facturacion.comprobantes;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.eclipse.microprofile.config.ConfigProvider;
import org.junit.jupiter.api.Test;

import io.jsonwebtoken.Jwts;
import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.common.ResourceArg;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;

import com.facturacion.commons.integracion.EntornoDeIntegracion;
import com.facturacion.commons.security.JwtVerificador;

/** La fila predeterminada de un catálogo, contra la base real: llega en la misma lista y solo hay una. */
@QuarkusTest
@QuarkusTestResource(value = EntornoDeIntegracion.class, initArgs = @ResourceArg(name = "prefijo", value = "COMPROBANTES"))
class CatalogosIT {

    @Test
    void testDeberiaDevolverElPredeterminadoEnLaMismaListaYDejarUnoSolo() throws GeneralSecurityException {
        String plataforma = crearTokenDePlataforma();
        assertEquals(List.of("01"), listarPredeterminados(plataforma, "forma_pago", "codigo"));
        assertEquals(List.of("PRODUCTO"), listarPredeterminados(plataforma, "tipo_item", "codigo"));

        actualizar(plataforma, "forma_pago", Map.of("codigo", "20", "descripcion", "Otros con utilización del sistema financiero", "vigente_desde", "2016-06-01",
            "predeterminado", true));
        assertEquals(List.of("20"), listarPredeterminados(plataforma, "forma_pago", "codigo"));

        actualizar(plataforma, "tarifa_impuesto", Map.of("impuesto_codigo", "2", "codigo_porcentaje", "4", "descripcion",
            "IVA 15%", "tarifa", "15", "tipo_tarifa", "PORCENTAJE", "vigente_desde", "1900-01-01", "predeterminado", true));
        actualizar(plataforma, "tarifa_impuesto", Map.of("impuesto_codigo", "2", "codigo_porcentaje", "0", "descripcion",
            "IVA 0%", "tarifa", "0", "tipo_tarifa", "PORCENTAJE", "vigente_desde", "1900-01-01", "predeterminado", true));
        assertEquals(List.of("0"), listarPredeterminados(plataforma, "tarifa_impuesto", "codigo_porcentaje"));
    }

    private static List<String> listarPredeterminados(String token, String catalogo, String columna) {
        return given().auth().oauth2(token).queryParam("limit", 200).when().get("/catalogos/" + catalogo).then().statusCode(200)
            .extract().jsonPath().getList("items.findAll { it.predeterminado }." + columna, String.class);
    }

    private static void actualizar(String token, String catalogo, Map<String, Object> fila) {
        given().auth().oauth2(token).contentType(ContentType.JSON).body(fila).when().put("/catalogos/" + catalogo).then()
            .statusCode(200);
    }

    private static String crearTokenDePlataforma() throws GeneralSecurityException {
        String clave = ConfigProvider.getConfig().getValue("IDENTIDAD_JWT_CLAVE_PRIVADA", String.class);
        PrivateKey privada = KeyFactory.getInstance("Ed25519")
            .generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(clave)));
        Instant ahora = Instant.now();
        return Jwts.builder().claim("tipo", "super_admin").issuer(JwtVerificador.EMISOR).subject(UUID.randomUUID().toString())
            .issuedAt(Date.from(ahora)).expiration(Date.from(ahora.plusSeconds(300))).signWith(privada).compact();
    }
}
