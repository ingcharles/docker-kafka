package com.facturacion.identidad;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.Map;
import java.util.UUID;

import jakarta.inject.Inject;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.common.ResourceArg;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.http.Method;
import io.restassured.response.ValidatableResponse;

import com.facturacion.commons.integracion.EntornoDeIntegracion;

/** Ser ADMIN de una empresa no da nada sobre otra: de punta a punta, contra Postgres real. */
@QuarkusTest
@QuarkusTestResource(value = EntornoDeIntegracion.class, initArgs = @ResourceArg(name = "prefijo", value = "IDENTIDAD"))
class AislamientoEntreEmpresasIT {

    private static final String CLAVE = "Frase-larga-de-prueba-41";

    @Inject
    Flyway flyway;

    private String rucPropio;
    private String rucAjeno;
    private Persona yo;
    private Persona otra;

    @BeforeEach
    void crearDosEmpresas() throws SQLException {
        rucPropio = generarRuc();
        rucAjeno = generarRuc();
        yo = registrarAdministrador(rucPropio);
        otra = registrarAdministrador(rucAjeno);
    }

    @Test
    void testDeberiaNegarLosMiembrosDeOtraEmpresa() {
        String ajenos = "/empresas/" + rucAjeno + "/usuarios";

        pedir(Method.GET, ajenos, null).statusCode(403);
        pedir(Method.POST, ajenos, Map.of("email", "intruso@ejemplo.com", "rol", "ADMIN", "nombres", "In", "apellidos", "Truso"))
            .statusCode(403);
        pedir(Method.PATCH, ajenos + "/" + otra.id(), Map.of("rol", "LECTURA")).statusCode(403);
        pedir(Method.DELETE, ajenos + "/" + otra.id(), null).statusCode(403);
    }

    @Test
    void testDeberiaNegarLosPermisosDeOtraEmpresa() {
        String ajenos = "/empresas/" + rucAjeno + "/usuarios/" + otra.id() + "/permisos";

        pedir(Method.GET, ajenos, null).statusCode(403);
        pedir(Method.PUT, ajenos + "/inventario:write", Map.of("efecto", "DENEGAR")).statusCode(403);
        pedir(Method.DELETE, ajenos + "/inventario:write", null).statusCode(403);
    }

    @Test
    void testDeberiaNoEncontrarEnLaEmpresaPropiaAlMiembroDeOtra() {
        String propios = "/empresas/" + rucPropio + "/usuarios/" + otra.id();

        pedir(Method.PATCH, propios, Map.of("rol", "LECTURA")).statusCode(404);
        pedir(Method.DELETE, propios, null).statusCode(404);
        pedir(Method.GET, propios + "/permisos", null).statusCode(404);
    }

    @Test
    void testDeberiaNegarSesionMenuYApiKeyDeOtraEmpresa() {
        pedir(Method.POST, "/usuarios/me/empresas/" + rucAjeno + "/token", Map.of()).statusCode(403);
        pedir(Method.GET, "/usuarios/me/menu?ruc=" + rucAjeno, null).statusCode(403);
        pedir(Method.POST, "/api-keys", Map.of("ruc", rucAjeno, "nombre", "intrusa")).statusCode(403);
    }

    @Test
    void testDeberiaNoVerNiRevocarLaApiKeyDeOtraPersona() {
        String ajena = enviar(otra.token(), Method.POST, "/api-keys", Map.of("ruc", rucAjeno, "nombre", "de la otra"))
            .statusCode(201).extract().jsonPath().getString("id");

        assertEquals(0, pedir(Method.GET, "/api-keys?ruc=" + rucAjeno, null).statusCode(200).extract().jsonPath().getInt("total"));
        pedir(Method.DELETE, "/api-keys/" + ajena, null).statusCode(404);
    }

    private ValidatableResponse pedir(Method metodo, String ruta, Map<String, String> cuerpo) {
        return enviar(yo.token(), metodo, ruta, cuerpo);
    }

    private static ValidatableResponse enviar(String token, Method metodo, String ruta, Map<String, String> cuerpo) {
        var peticion = given().header("Authorization", "Bearer " + token).contentType(ContentType.JSON);
        if (cuerpo != null) {
            peticion.body(cuerpo);
        }
        return peticion.when().request(metodo, ruta).then();
    }

    private Persona registrarAdministrador(String ruc) throws SQLException {
        String correo = UUID.randomUUID() + "@ejemplo.com";
        String id = given().contentType(ContentType.JSON)
            .body(Map.of("email", correo, "password", CLAVE, "nombres", "Ana", "apellidos", "Prueba"))
            .when().post("/usuarios").then().statusCode(201).extract().jsonPath().getString("id");
        asignarRolAdmin(correo, ruc);
        String token = given().contentType(ContentType.JSON).body(Map.of("email", correo, "password", CLAVE))
            .when().post("/usuarios/login").then().statusCode(200).extract().jsonPath().getString("token");
        return new Persona(id, token);
    }

    private void asignarRolAdmin(String correo, String ruc) throws SQLException {
        String insercion = "insert into identidad.usuario_empresa_rol (usuario_id, ruc, rol, creado_en) "
            + "select id, ?, 'ADMIN', now() from identidad.usuario where email = ?";
        try (Connection conexion = flyway.getConfiguration().getDataSource().getConnection();
                PreparedStatement sentencia = conexion.prepareStatement(insercion)) {
            sentencia.setString(1, ruc);
            sentencia.setString(2, correo);
            assertEquals(1, sentencia.executeUpdate());
        }
    }

    private static String generarRuc() {
        return String.valueOf(1_000_000_000_000L + Math.floorMod(UUID.randomUUID().getMostSignificantBits(), 700_000_000_000L));
    }

    private record Persona(String id, String token) {
    }
}
