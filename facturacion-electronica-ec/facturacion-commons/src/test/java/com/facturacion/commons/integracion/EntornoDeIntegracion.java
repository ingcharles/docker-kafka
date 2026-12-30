package com.facturacion.commons.integracion;

import io.quarkus.test.common.QuarkusTestResourceLifecycleManager;
import org.testcontainers.containers.Network;
import org.testcontainers.images.builder.Transferable;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Postgres y Kafka desechables para las pruebas de integración ({@code mvn verify -DskipITs=false}; necesitan Docker).
 * <p>
 * Postgres se inicializa con el mismo {@code postgres/init/00-schemas.sh} que los ambientes, así el servicio arranca y
 * migra con su rol de mínimo privilegio. Los valores se entregan con los nombres de las variables de entorno para que
 * el {@code application.properties} real sea el que se prueba. Recibe el argumento {@code prefijo} (IDENTIDAD, FIRMA...).
 */
public class EntornoDeIntegracion implements QuarkusTestResourceLifecycleManager {

    private static final String ARGUMENTO_PREFIJO = "prefijo";
    private static final String BASE_DE_DATOS = "facturacion";
    private static final String CLAVE_DE_PRUEBA = "clave-de-integracion";
    /** `-Dintegracion.imagen.postgres=...` usa otra imagen compatible, p. ej. la del proyecto si no hay salida a Docker Hub. */
    private static final String PROPIEDAD_IMAGEN_POSTGRES = "integracion.imagen.postgres";
    private static final String IMAGEN_OFICIAL_POSTGRES = "postgres";
    private static final String IMAGEN_POSTGRES = IMAGEN_OFICIAL_POSTGRES + ":16-alpine";
    private static final String IMAGEN_KAFKA = "apache/kafka:4.4.0";
    private static final Path INICIO_DE_ESQUEMAS = Path.of("..", "..", "postgres", "init", "00-schemas.sh");
    private static final String DESTINO_DE_ESQUEMAS = "/docker-entrypoint-initdb.d/00-schemas.sh";
    private static final int PERMISOS_DEL_GUION = 0755;
    private static final int BYTES_DE_LA_CLAVE_MAESTRA = 32;
    private static final List<String> ROLES = List.of("INVENTARIO", "FIRMA", "COMPROBANTES", "SRI", "NOTIFICACION",
        "ORQUESTACION", "IDENTIDAD");

    private String prefijo;
    private Network red;
    private PostgreSQLContainer postgres;
    private KafkaContainer kafka;

    @Override
    public void init(Map<String, String> argumentos) {
        prefijo = argumentos.get(ARGUMENTO_PREFIJO);
    }

    @Override
    public Map<String, String> start() {
        red = Network.newNetwork();
        postgres = new PostgreSQLContainer(DockerImageName.parse(System.getProperty(PROPIEDAD_IMAGEN_POSTGRES, IMAGEN_POSTGRES))
            .asCompatibleSubstituteFor(IMAGEN_OFICIAL_POSTGRES))
            .withNetwork(red)
            .withDatabaseName(BASE_DE_DATOS)
            .withCopyToContainer(Transferable.of(leerInicioDeEsquemas(), PERMISOS_DEL_GUION), DESTINO_DE_ESQUEMAS);
        ROLES.forEach(rol -> postgres.withEnv(rol + "_DB_PASSWORD", CLAVE_DE_PRUEBA));
        kafka = new KafkaContainer(DockerImageName.parse(IMAGEN_KAFKA)).withNetwork(red);
        postgres.start();
        kafka.start();
        return configuracion();
    }

    @Override
    public void stop() {
        if (kafka != null) {
            kafka.stop();
        }
        if (postgres != null) {
            postgres.stop();
        }
        if (red != null) {
            red.close();
        }
    }

    private Map<String, String> configuracion() {
        String servidor = "%s:%d/%s".formatted(postgres.getHost(), postgres.getMappedPort(PostgreSQLContainer.POSTGRESQL_PORT), BASE_DE_DATOS);
        KeyPair llaves = generarLlaves();
        Map<String, String> valores = new HashMap<>();
        valores.put(prefijo + "_DB_PASSWORD", CLAVE_DE_PRUEBA);
        valores.put(prefijo + "_DB_REACTIVE_URL", "postgresql://" + servidor);
        valores.put(prefijo + "_DB_JDBC_URL", "jdbc:postgresql://" + servidor);
        valores.put("KAFKA_BOOTSTRAP_SERVERS", kafka.getBootstrapServers());
        valores.put("CORS_ORIGINS", "http://localhost:4200");
        valores.put("IDENTIDAD_JWT_CLAVE_PRIVADA", enBase64(llaves.getPrivate().getEncoded()));
        valores.put("IDENTIDAD_JWT_CLAVE_PUBLICA", enBase64(llaves.getPublic().getEncoded()));
        valores.put("FIRMA_CIFRADO_CLAVE_MAESTRA", enBase64(bytesAleatorios(BYTES_DE_LA_CLAVE_MAESTRA)));
        valores.put("SMTP_HOST", "localhost");
        valores.put("SMTP_USERNAME", "integracion");
        valores.put("SMTP_PASSWORD", CLAVE_DE_PRUEBA);
        valores.put("SMTP_FROM", "integracion@example.com");
        return valores;
    }

    /** Sin retornos de carro: un clon en Windows con autocrlf dejaría `#!/bin/sh^M` y Postgres se saltaría el inicio. */
    private static byte[] leerInicioDeEsquemas() {
        try {
            return Files.readString(INICIO_DE_ESQUEMAS).replace("\r", "").getBytes(StandardCharsets.UTF_8);
        } catch (IOException excepcion) {
            throw new UncheckedIOException("No se pudo leer " + INICIO_DE_ESQUEMAS.toAbsolutePath(), excepcion);
        }
    }

    private static KeyPair generarLlaves() {
        try {
            return KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        } catch (NoSuchAlgorithmException excepcion) {
            throw new IllegalStateException("El JDK no soporta Ed25519", excepcion);
        }
    }

    private static byte[] bytesAleatorios(int cantidad) {
        byte[] bytes = new byte[cantidad];
        new SecureRandom().nextBytes(bytes);
        return bytes;
    }

    private static String enBase64(byte[] bytes) {
        return Base64.getEncoder().encodeToString(bytes);
    }
}
