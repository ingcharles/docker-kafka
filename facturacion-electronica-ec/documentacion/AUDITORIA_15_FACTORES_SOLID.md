# Auditoría 15-Factor y SOLID — facturación electrónica (Quarkus 3.40.1, Kubernetes)

Fecha: 2026-12-01. Código: `ceebf8f` (rama `facturacion_api_manager_25_11_2026`). Manifiestos: repositorio `facturacion-despliegue`,
misma rama.

**Alcance.** Revisión estática: no se compiló, no se corrieron pruebas ni se desplegó en un clúster. El código Java se revisó por
búsquedas en todo el árbol y lectura de las clases críticas, no línea por línea. Los escenarios de falla salen de leer el código y no
se han reproducido.

**Archivos clave.** Están todos: `pom.xml`, `application.properties`, `Dockerfile` y manifiestos (Kustomize, no Helm).

## 1. Resumen ejecutivo

| Dimensión | Nota |
|---|---|
| Madurez cloud-native con Quarkus en Kubernetes | **6,5 / 10** |
| SOLID y arquitectura hexagonal | **7 / 10** |
| Global | **6,5 / 10** |

**Fortalezas:** outbox e inbox en la misma transacción, `SKIP LOCKED` en relays y en el poller del SRI, transiciones de saga
condicionadas por estado, plazos en base de datos, Kafka y SOAP, contenedores sin root y de solo lectura, NetworkPolicy
`default-deny`, `domain` y `application` sin imports de `infrastructure`.

**Lo que más pesa:** transacciones abiertas durante llamadas lentas, envíos al SRI sin vía de recuperación, orden de eventos no
garantizado, presupuesto de conexiones que no cierra en producción y revocaciones de api-key no cargadas al arrancar un pod.

## 2. Matriz de los 15 factores

| # | Factor | Estado | Análisis |
|---|---|---|---|
| 1 | Un código base | Parcial | Monorepo con 7 contextos, cada uno con `pom.xml`, imagen y esquema propios. `facturacion-commons` en `SNAPSHOT` acopla los builds y el CI reconstruye los 7 ante cualquier cambio. |
| 2 | API First | No cumple | Código primero. `wso2/scripts/generar-contrato.pl` deriva el OpenAPI leyendo las clases `Resource`. No hay AsyncAPI ni esquema de mensajes: los records se duplican entre servicios sin prueba de contrato. |
| 3 | Dependencias | Parcial | Multi-etapa, `fast-jar`, BOM de Quarkus, usuario 10001. Imágenes base por etiqueta y no por digest, 8 `pom.xml` repiten versiones, sin SBOM (`sbom: false`) ni análisis de vulnerabilidades en CI, y conviven `quarkus-rest-jsonb` y `quarkus-jackson`. |
| 4 | Build, release, run | Parcial | Las propiedades fijas en build (`db-kind`, `root-path`) no impiden promover. Pero **cada rama de ambiente reconstruye las imágenes** (`facturacion-flujo.yml`): producción no ejecuta el binario probado. |
| 5 | Configuración y credenciales | Parcial | Secretos por variable de entorno y `secretKeyRef`, cada Deployment toma solo sus claves. Sin Vault ni operador de secretos. `env/desarrollo.secretos.env` está versionado (decisión ya tomada). |
| 6 | Logs | Cumple | JSON a stdout con `LOG_FORMATO_JSON=true` en Kubernetes, sin archivos, con códigos propios. Falta `traceId` (ver 14). |
| 7 | Desechabilidad | Parcial | `SIGTERM` llega a la JVM, `preStop` 5 s + `shutdown.timeout` 30 s < 45 s de gracia. `quarkus.shutdown.timeout` cubre HTTP; una llamada al SRI puede durar 40 s y quedar cortada (se reentrega). |
| 8 | Servicios de respaldo | Parcial | Todo configurable y con plazos. Sin SmallRye Fault Tolerance: ni `@Retry` ni `@CircuitBreaker`. |
| 9 | Paridad de entornos | No cumple | Las URL explícitas desactivan Dev Services; no hay `@QuarkusTest` ni Testcontainers. Las pruebas son unitarias con dobles. La paridad depende de Docker Compose. |
| 10 | Procesos administrativos | Parcial | Flyway `migrate-at-start`: su bloqueo evita ejecuciones simultáneas, pero el usuario de la aplicación necesita DDL y una migración larga compite con el `startupProbe` (180 s). Los tópicos sí van en un Job. |
| 11 | Enlace de puertos | Cumple | 8080 y UID 10001 coherentes entre Dockerfile y manifiestos (la imagen es Temurin, no UBI: no aplica 185). Métricas y health comparten el puerto de negocio; el Ingress no publica `/q`. |
| 12 | Sin estado | Parcial | En memoria por pod: lista de revocadas (`RevocacionApiKeys`), ritmo SMTP (`LimitadorDeCorreo`) y caché de plantillas. Los límites de uso sí están en Postgres. |
| 13 | Concurrencia | Parcial | Sin `.await()` ni `Thread.sleep`; el trabajo bloqueante va a workers. Problemas de transacción y de escalado en la sección 4. |
| 14 | Telemetría | Parcial | `smallrye-health` y Micrometer en los 7, ServiceMonitors y alertas. **Sin OpenTelemetry**, sin métricas de negocio propias ni health checks propios. `startupProbe` usa `/live` en lugar de `/started`. |
| 15 | Autenticación y autorización | Parcial | JWT Ed25519 verificado localmente en un filtro JAX-RS; el dominio no depende de librerías de seguridad. No usa `quarkus-security` ni `@RolesAllowed`: los permisos son llamadas `exigirX` en cada recurso, y en `identidad-service` el filtro global está apagado, así que un recurso nuevo sin `@Autenticado` queda público. Ver riesgo C3. |

## 3. Hallazgos de arquitectura y SOLID

### D — Inversión de dependencias

`domain` no importa Quarkus, JPA ni JAX-RS. `domain` y `application` no importan `infrastructure`.

| Fuga | Dónde |
|---|---|
| SQL y cliente de Postgres en la aplicación (`PgPool`, `Row`, `PgException`) | `comprobantes` · `application/service/CatalogoAdminService` |
| Tipos REST en DTO (`@RestForm`, `FileUpload`, `MediaType`) | `firma` · `SubirCertificadoRequest`, `SubirLogoRequest`; `inventario` · `SubirImagenRequest` |
| `Vertx` / `Context` en un caso de uso | `notificacion` · `NotificacionService` |
| `Panache`, `@WithTransaction`, `@WithSession` de `io.quarkus` | Casi todos los `application/service` (39 imports). Falta un puerto de transacción |
| `io.smallrye.mutiny.Uni` en el dominio | Puertos de `domain/port` y `domain/repository` (concesión razonable para un stack reactivo; incumple la regla estricta) |
| El estado HTTP entra al dominio por las excepciones | `facturacion-commons` · `ErrorCatalogo.estadoHttp()` |

### S — Responsabilidad única

- `orquestacion` · `OrquestadorSagaService`: 606 líneas y 13 métodos públicos (eventos, reintentos, reenvíos y consultas).
- `firma` · `FirmarComprobanteConsumer`: un adaptador que arma el evento, lo serializa, escribe el outbox y decide el resultado. Es un caso de uso dentro de la infraestructura.
- `sri` · `SriConectorService.guardarResultadoRecepcion` y `aplicarResultadoAutorizacion`: construyen y cambian `EnvioSri` con setters; esas transiciones son del dominio (la regla está en `CLAUDE.md`).
- Los consumidores de `sri`, `firma`, `notificacion` y `comprobantes` usan `MensajeProcesadoRepository` concreto; solo el orquestador tiene el puerto `MensajesProcesados`.

### O — Abierto/cerrado

Los puertos permiten cambiar SOAP, correo, PDF o cifrado sin tocar casos de uso. En cambio, agregar un paso a la saga obliga a editar
los `switch` por tipo de evento de `OrquestadorSagaService`. El `OutboxRelay` está copiado en 6 servicios: un arreglo se repite 6 veces.

### L e I

- **Liskov:** no encontré implementaciones que rompan su contrato en lo revisado. Los contratos (nulo si no existe, excepciones) no están documentados ni probados contra el adaptador real. No es una revisión exhaustiva.
- **Segregación:** los puertos mayores tienen 9 métodos (`InstanciaSagaRepository`, `ItemRepository`). Sin problema relevante.

## 4. Riesgos críticos en Kubernetes

### Críticos

**C1. Transacción abierta durante la llamada al SRI.** `EnviarComprobanteCommandConsumer.procesarComando` lleva `@WithTransaction` y
envuelve `SriConectorService.procesarComando`, que llama al SOAP. Los `withSession`/`withTransaction` internos se unen a la
transacción externa. Se retiene una conexión hasta 40 s y, si el plazo del SRI supera `idle_in_transaction_session_timeout` (60 s),
Postgres la cancela.

**C2. Un envío en `ERROR_CONSULTA` no se recupera.** El poller solo toma envíos `RECIBIDO`; el reintento de la saga
(`reintentarUltimoComando`, también `POST /{comprobanteId}/retry`) republica el mismo payload con el mismo `eventId`, y el inbox del
conector lo descarta; `EnvioSriResource` no tiene escrituras. La saga termina `EXPIRADA` aunque el SRI autorice después.

**C3. Un pod nuevo acepta api-keys revocadas.** `RevocacionApiKeysConsumer` relee el tópico al arrancar, pero la readiness no espera
a que termine. Entre `Ready` y el fin de la lectura, una key revocada pasa. Cada arranque deja además un grupo de consumo huérfano.

**C4. El orden de los eventos no está garantizado.** Con varias réplicas, `FOR UPDATE SKIP LOCKED` reparte lotes que se publican en
paralelo; con una sola, `OutboxRelay` continúa tras un fallo y publica eventos posteriores del mismo agregado. Los comandos de
comprobante se protegen por estado, pero `ItemLocalRepositoryImpl.insertarOActualizar` sobrescribe sin comparar fechas: un evento
viejo puede dejar impuestos desactualizados.

**C5. Las conexiones no alcanzan.** `%prod...reactive.max-size=20` × 7 servicios: 560 con 4 réplicas y 1.120 con 8. El overlay de
producción apunta directo a `5432`; el Postgres de referencia usa `max_connections=200` y PgBouncer `max_client_conn=1000`.
Son techos bajo carga, y no conozco el `max_connections` de tu servidor de producción.

### Altos

- **A1. Sin reintento ni cortacircuito.** Una caída breve del SRI manda el comando a la DLQ al primer fallo; se recupera cuando el watchdog reintenta (15 min).
- **A2. RIDE dentro de la transacción.** `ActualizarComprobanteCommandConsumer` (`@WithTransaction`) genera el PDF con la conexión tomada.
- **A3. El ritmo SMTP se multiplica.** `LimitadorDeCorreo` es por pod: con 4 a 8 réplicas se envía 4 a 8 veces más rápido de lo configurado.
- **A4. Outbox con techo y sin salida.** Un lote de 20 por segundo y por réplica; un evento que nunca se publica se reintenta para siempre y 20 así bloquean el relay. No encontré purga de `outbox_event` ni de `processed_message`.
- **A5. Producción no ejecuta la imagen probada** (factor 4).

### Medios

- **M1.** `SagaWatchdog` corre en todas las réplicas; `registrarReintento` no compara el contador, así que dos lecturas simultáneas gastan dos reintentos (ventana estrecha).
- **M2.** El HPA de producción llega a 8 réplicas y los tópicos tienen 6 particiones: 2 pods sin consumir. Escala por CPU, no por lag.
- **M3.** `ComprobanteAutorizado` lleva el RIDE en base64 y el XML, sin `max.request.size` ni `max.message.bytes` configurados. Una factura grande podría pasar 1 MB (no probado).
- **M4.** Si el pod muere entre enviar el correo y confirmar el inbox, el correo se repite.

## 5. Plan de remediación

Orden sugerido: C1, C5, C2, C3, C4, A1, A3, A5. Los fragmentos **no se han compilado ni probado**; cada cambio necesita su prueba
`testDeberia...`.

### C1 — Consumidor del SRI sin transacción abierta

```java
// EnviarComprobanteCommandConsumer (sin @WithTransaction; conserva la validación y el log de duplicado)
return Panache.withSession(() -> mensajeProcesadoRepository.esMensajeProcesado(command.eventId()))
    .onItem().transformToUni(procesado -> {
        if (Boolean.TRUE.equals(procesado)) {
            return Uni.createFrom().voidItem();
        }
        return sriConectorService.enviarARecepcion(command)
            .onItem().transformToUni(resultado -> Panache.withTransaction(
                () -> sriConectorService.registrarRecepcion(command, resultado)
                    .chain(() -> mensajeProcesadoRepository.persist(MensajeProcesadoEntity.of(command.eventId())))))
            .replaceWithVoid();
    });

// SriConectorService (CLAVE_URL_RECEPCION = "sri.recepcion.url")
public Uni<RecepcionResultado> enviarARecepcion(EnviarComprobanteCommand command) {
    AmbienteSri ambiente = AmbienteSri.valueOf(command.ambiente());
    return Panache.withSession(() -> configuracionEmpresaLocalRepository
            .findByRucAndClave(command.empresaRuc(), CLAVE_URL_RECEPCION))
        .onItem().transformToUni(configuracion -> recepcionClient.validarComprobante(
            command.xmlFirmado(), ambiente, configuracion == null ? null : configuracion.getValor()));
}

public Uni<Void> registrarRecepcion(EnviarComprobanteCommand command, RecepcionResultado resultado) {
    return guardarResultadoRecepcion(command, AmbienteSri.valueOf(command.ambiente()), resultado);
}
```

Para A2, aplicar el mismo esquema: leer, generar el RIDE sin transacción y guardar en una transacción corta que vuelva a comprobar el estado.

### C5 — Presupuesto de conexiones

```properties
# application.properties de los 7
%prod.quarkus.datasource.reactive.max-size=${DB_POOL_MAXIMO:10}
```

```yaml
# overlays/produccion/kustomization.yaml, en facturacion-comun
- DB_POOL_MAXIMO=10
- DB_REACTIVE_URL=postgresql://CAMBIAR-host-pgbouncer:6432/facturacion
```

Con 8 réplicas quedan 560 conexiones de cliente hacia PgBouncer. Con PgBouncer, los plazos se fijan por rol (ver `postgres/README.md`).
`DB_JDBC_URL` (Flyway) sigue en 5432.

### C2 — Reabrir la consulta de autorización

```java
// EnvioSri (dominio)
public boolean reabrirConsulta() {
    if (estado != EstadoEnvioSri.ERROR_CONSULTA) {
        return false;
    }
    estado = EstadoEnvioSri.RECIBIDO;
    intentosAutorizacion = 0;
    ultimaConsultaEn = null;
    return true;
}
```

Exponerlo con un `POST` en `EnvioSriResource` (permiso de escritura, `200` + recurso, `ApiException` si no aplica). El poller lo retoma
sin reenviar el comprobante. La saga ya acepta `SriAutorizado` desde `EXPIRADA`.

### C3 — No estar listo hasta cargar las revocaciones

```java
@Readiness
@ApplicationScoped
public class RevocacionesCargadasVerificacion implements AsyncHealthCheck {

    private static final String CANAL = "apikey-revocaciones-in";
    private static final String NOMBRE = "revocaciones-cargadas";

    private final AtomicBoolean cargadas = new AtomicBoolean();

    @Inject
    KafkaClientService clientes;

    @Override
    public Uni<HealthCheckResponse> call() {
        if (cargadas.get()) {
            return Uni.createFrom().item(HealthCheckResponse.up(NOMBRE));
        }
        KafkaConsumer<String, String> consumidor = clientes.getConsumer(CANAL);
        return consumidor.runOnPollingThread(cliente -> {
                Set<TopicPartition> particiones = cliente.assignment();
                Map<TopicPartition, Long> finales = cliente.endOffsets(particiones);
                return !particiones.isEmpty()
                    && particiones.stream().allMatch(p -> cliente.position(p) >= finales.get(p));
            })
            .map(alDia -> {
                cargadas.set(alDia);
                return HealthCheckResponse.named(NOMBRE).status(alDia).build();
            });
    }
}
```

`KafkaConsumer` es el de `io.smallrye.reactive.messaging.kafka`. La posición indica mensajes leídos, no necesariamente procesados;
queda una ventana mínima. Requiere `quarkus-smallrye-health` donde viva la clase.

### C4 — Orden de publicación

Dos medidas: un solo relay activo por servicio, y que la réplica de datos ignore los eventos viejos.

```java
// OutboxEventRepository: el bloqueo se suelta con la transacción y funciona con PgBouncer en modo transaction
public Uni<Boolean> intentarTomarTurno() {
    return Panache.getSession().chain(session -> session
        .createNativeQuery("select pg_try_advisory_xact_lock(hashtext(current_schema() || '.outbox'))", Boolean.class)
        .getSingleResult());
}
```

El relay publica solo si obtiene el turno y deja de publicar un agregado tras su primer fallo.

```java
// ItemLocalRepositoryImpl.insertarOActualizar, antes de actualizar
if (existente.actualizadoEn.isAfter(domain.getActualizadoEn())) {
    return Uni.createFrom().item(mapper.toDomain(existente));
}
```

### A1 — Tolerancia a fallos en el SRI

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-smallrye-fault-tolerance</artifactId>
</dependency>
```

```java
// SriRecepcionClient (los números van como constantes)
@Retry(maxRetries = REINTENTOS, delay = ESPERA_MS, retryOn = ErrorInternoException.class)
@CircuitBreaker(requestVolumeThreshold = VOLUMEN_MINIMO, failureRatio = PROPORCION_FALLOS, delay = APERTURA_MS)
public Uni<RecepcionResultado> validarComprobante(String xmlFirmado, AmbienteSri ambiente, String urlOverride) { ... }
```

Reintentar recepción es seguro porque los identificadores 43 y 70 se tratan como recibido. Aplicar **después de C1** y ampliar la
edad máxima del registro sin procesar (60 s por defecto), o los reintentos marcarán el canal como caído:

```properties
mp.messaging.incoming.sri-comandos-in.throttled.unprocessed-record-max-age.ms=180000
```

### A3 y M1

```yaml
# base/notificacion-service/kustomization.yaml: intervalo por pod = intervalo global x réplicas máximas (8 en producción)
- NOTIFICACION_SMTP_INTERVALO_MINIMO_MS=16000
```

```java
// InstanciaSagaRepositoryImpl.registrarReintento: solo gana quien leyó el contador vigente
repository.update("reintentos = reintentos + 1, updatedAt = ?1 where id = ?2 and state = ?3 and reintentos = ?4",
    Instant.now(), comprobanteId, estadoActual.name(), reintentosLeidos)
```

### A5 — Construir una vez y promover el digest

Construir imágenes solo en `desarrollo`. En `pruebas` y `produccion`, el job `promover` copia los digests del overlay del ambiente
anterior (`kustomize edit set image <nombre>=<registro>/<imagen>@sha256:...`) en vez de ejecutar el job `imagenes`.

### Observabilidad y probes

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-opentelemetry</artifactId>
</dependency>
```

```properties
quarkus.otel.exporter.otlp.endpoint=${OTEL_ENDPOINT:http://localhost:4317}
```

Hace falta un colector y una regla de salida en las NetworkPolicy.

```yaml
startupProbe:
  httpGet:
    path: /comprobantes/api/v1/q/health/started   # igual en cada servicio con su ruta base
    port: http
```

Para M2, bajar `maxReplicas` a 6 en producción o subir las particiones antes de tener carga.
