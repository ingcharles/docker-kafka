package com.facturacion.orquestacion;

import com.facturacion.commons.integracion.EntornoDeIntegracion;
import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.common.ResourceArg;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

/** El servicio completo levanta contra Postgres (con su rol de mínimo privilegio) y Kafka reales. */
@QuarkusTest
@QuarkusTestResource(value = EntornoDeIntegracion.class, initArgs = @ResourceArg(name = "prefijo", value = "ORQUESTACION"))
class ArranqueIT {

    @Inject
    Flyway flyway;

    @Test
    void testDeberiaAplicarTodasLasMigracionesDelEsquemaOrquestacion() {
        assertEquals(0, flyway.info().pending().length);
    }

    @Test
    void testDeberiaQuedarListoParaAtender() {
        given().when().get("/q/health/ready").then().statusCode(200);
    }
}
