package com.facturacion.identidad;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.inject.Inject;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.common.ResourceArg;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;

import com.facturacion.commons.integracion.EntornoDeIntegracion;
import com.facturacion.identidad.domain.service.CodigoTotp;

/** El inicio de sesión en dos pasos de punta a punta: migración, consultas y endpoints contra Postgres real. */
@QuarkusTest
@TestProfile(SegundoFactorIT.ConSegundoFactor.class)
@QuarkusTestResource(value = EntornoDeIntegracion.class, initArgs = @ResourceArg(name = "prefijo", value = "IDENTIDAD"))
class SegundoFactorIT {

    public static class ConSegundoFactor implements QuarkusTestProfile {

        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("identidad.segundo-factor.habilitado", "true",
                "identidad.cifrado.clave", "clave-solo-para-pruebas");
        }
    }

    private static final String CLAVE = "Frase-larga-de-prueba-41";

    @Inject
    Flyway flyway;

    @Test
    void testDeberiaPedirElSegundoFactorAlRolQueLoExigeYAbrirSesionConElCodigo() throws SQLException {
        String correo = registrar();
        assertNotNull(iniciarSesion(correo).statusCode(200).extract().jsonPath().getString("token"));

        asignarRolAdmin(correo);
        Map<String, Object> primerPaso = iniciarSesion(correo).statusCode(200).extract().jsonPath().getMap("$");
        assertEquals(null, primerPaso.get("token"));
        assertEquals(true, primerPaso.get("requiereAlta"));
        String desafio = (String) primerPaso.get("desafio");

        String secreto = enviar("/usuarios/login/segundo-factor/alta", Map.of("desafio", desafio))
            .statusCode(200).extract().jsonPath().getString("secreto");

        enviar("/usuarios/login/segundo-factor", Map.of("desafio", desafio, "codigo", "000000x"))
            .statusCode(401);
        List<String> recuperacion = enviar("/usuarios/login/segundo-factor",
                Map.of("desafio", desafio, "codigo", calcularCodigo(secreto)))
            .statusCode(200).extract().jsonPath().getList("codigosRecuperacion", String.class);
        assertEquals(10, recuperacion.size());

        // El desafío ya se usó.
        enviar("/usuarios/login/segundo-factor", Map.of("desafio", desafio, "codigo", recuperacion.get(0)))
            .statusCode(401);

        Map<String, Object> segundaVez = iniciarSesion(correo).extract().jsonPath().getMap("$");
        assertEquals(false, segundaVez.get("requiereAlta"));
        String otroDesafio = (String) segundaVez.get("desafio");
        enviar("/usuarios/login/segundo-factor", Map.of("desafio", otroDesafio, "codigo", recuperacion.get(0)))
            .statusCode(200);

        // Un código de recuperación sirve una sola vez.
        String tercerDesafio = iniciarSesion(correo).extract().jsonPath().getString("desafio");
        enviar("/usuarios/login/segundo-factor", Map.of("desafio", tercerDesafio, "codigo", recuperacion.get(0)))
            .statusCode(401);
    }

    private String registrar() {
        String correo = UUID.randomUUID() + "@ejemplo.com";
        enviar("/usuarios", Map.of("email", correo, "password", CLAVE, "nombres", "Ana", "apellidos", "Prueba")).statusCode(201);
        return correo;
    }

    private void asignarRolAdmin(String correo) throws SQLException {
        String insercion = "insert into identidad.usuario_empresa_rol (usuario_id, ruc, rol, creado_en) "
            + "select id, '1790000000001', 'ADMIN', now() from identidad.usuario where email = ?";
        try (Connection conexion = flyway.getConfiguration().getDataSource().getConnection();
                PreparedStatement sentencia = conexion.prepareStatement(insercion)) {
            sentencia.setString(1, correo);
            assertEquals(1, sentencia.executeUpdate());
        }
    }

    private static ValidatableResponse iniciarSesion(String correo) {
        return enviar("/usuarios/login", Map.of("email", correo, "password", CLAVE));
    }

    private static ValidatableResponse enviar(String ruta, Map<String, String> cuerpo) {
        return given().contentType(ContentType.JSON).body(cuerpo).when().post(ruta).then();
    }

    private static String calcularCodigo(String secretoBase32) {
        return CodigoTotp.calcularCodigo(decodificar(secretoBase32), CodigoTotp.calcularPaso(Instant.now()), CodigoTotp.DIGITOS);
    }

    private static byte[] decodificar(String base32) {
        byte[] bytes = new byte[base32.length() * 5 / 8];
        int acumulado = 0;
        int bits = 0;
        int posicion = 0;
        for (char caracter : base32.toCharArray()) {
            acumulado = (acumulado << 5) | "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(caracter);
            bits += 5;
            if (bits >= 8) {
                bits -= 8;
                bytes[posicion++] = (byte) (acumulado >> bits);
            }
        }
        return bytes;
    }
}
