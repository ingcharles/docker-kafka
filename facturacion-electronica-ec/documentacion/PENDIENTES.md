# Tareas pendientes (estado al 2026-12-08)

Para retomar el trabajo en otra computadora. Cubre los **dos repositorios**: `docker-kafka` (código, este) y `facturacion-despliegue` (Kubernetes, ArgoCD, Harbor).
Ambos en la rama `facturacion_api_manager_01_12_2026`. Las notas de memoria de Claude Code son locales de cada máquina y **no** viajan con el repositorio: lo que importa está aquí.

## 0. Para retomar (estado al 2026-12-08, noche)

Rama `facturacion_integracion_frontend_07_12_2026`. Lo de esta lista quedó en los commits `075c54b` (permisos en el token web, OpenAPI tipado, micro de clientes, agente de retención/RIMPE) y `eda15b8`; lo posterior (2026-12-09) está en el árbol de trabajo hasta el siguiente commit.

### 0.1 Hecho y verificado solo con pruebas (sin servicios levantados)

| Qué | Dónde | Verificado |
|---|---|---|
| Agente de retención y régimen RIMPE en la empresa | firma V13 (`empresa.agente_retencion`, `regimen_rimpe`), DTOs, *Datos de la empresa* y leyendas en *Nueva factura* | `mvn package`; lint, pruebas y build de los 2 micros |
| Permisos en el token web | claim `perms` (identidad), `@PermisoDeModulo` en 11 recursos, `ApiKeyAuthFilter` exige `<modulo>:write` al escribir → 403 `GEN-403-007`. Las api-keys no llevan `perms` y siguen igual (la emisión al SRI no cambia) | pruebas unitarias (ARQUITECTURA.md §8) |
| OpenAPI (B11) | GET tipados (`Uni<T>`) y esquema de la respuesta de cada escritura en los 7 servicios | documentos en `target/openapi` | Completado el 2026-12-09: `ApiKeyResponse`, `MenuResponse`, `ModuloMenuResponse`, `OpcionMenuResponse` (identidad) y `PlantillaPorDefectoResponse`, `VariablePlantillaResponse` (notificación) ya salen en el documento. Causa: SmallRye no deduce el 200 de un método que declara solo `@APIResponse` de error (400, 403); hay que declarar también el 200 |
| Limpieza de `limite_uso` | `PurgaLimites` (commons), cada hora (`LIMITES_PURGA_CADA`), log `GEN-202` | `PurgaLimitesTest` |
| Colección Postman | `documentacion/postman/Accesos_Menu_Permisos.postman_collection.json` (token web con `perms`, menú, roles, CRUD de módulos y opciones, DENEGAR → 403) | JSON válido; no ejecutada |
| `micro-clientes` (4208, `/clientes`) | listado con filtros, alta, edición, activar/desactivar; menú en identidad V22 | lint, 12 pruebas y build; el shell lo sirve |
| `micro-reportes` (4209, `/reportes`) | una pantalla para los 12 reportes (ventas, ventas netas, por cliente, por producto, por forma de pago, por establecimiento, observados, impuestos, retenciones, valoración, movimientos y salidas); menú en identidad V24 | lint, pruebas y build; sin probar con datos reales |
| Vocabulario «usuario» | la persona con cuenta es un *usuario* en pantallas, textos de la API y comentarios; la ruta de *Usuarios y permisos* y los textos de roles/tablas pasaron a V23 de identidad. «Persona» queda solo para persona natural o jurídica del SRI | pruebas del frontend; V23 aplicada |
| Formularios en rejilla | `.formulario-rejilla` de `ui`: filas de dos columnas 6 y 6 (una en pantallas angostas); los micros ya no la redefinen | build; sin ver en navegador |
| Validación de identificación compartida | `comun/src/identificacion.ts` (antes en emisión) | pruebas de `comun` y de emisión |
| Catálogos desde la base en los combos | `tipo_comprobante` nuevo (`V28`, comprobantes-service, `GET /catalogos/tipo_comprobante`) y `tipo_identificacion` en clientes; `ListaCatalogo` en `ui`; descripciones legibles (`V29`) | pruebas del backend y de los 4 micros; sin probar contra la API en marcha |

Regresión: `mvn -B install` de los 8 módulos, **638 pruebas, 0 fallos**.

### 0.2 Si Docker no arranca (pasó en otro equipo; en el de 2026-12-09 funciona)

Docker Desktop abre, pero el motor no sube: la virtualización está apagada en el firmware (`(Get-CimInstance Win32_Processor).VirtualizationFirmwareEnabled` → `False`) y WSL2 falla con `HCS_E_HYPERV_NOT_INSTALLED`. Antes de seguir:

1. Activar Intel VT-x / AMD-V (SVM) en la BIOS y reiniciar.
2. Si sigue fallando, en PowerShell como administrador: `wsl --install --no-distribution` y reiniciar.
3. Comprobar con `docker version` (debe mostrar la sección *Server*).

### 0.3 Orden para mañana

1. **Levantar todo** (con Docker arriba):
   - Kafka HA: `cd kafka && docker compose --env-file env/desarrollo.env -f docker-compose.ha.yml up -d` (el compose de 1 nodo no sirve con `desarrollo.env`).
   - Servicios: `./scripts/compose.sh desarrollo up -d --build`. **Hay que reconstruir las 7 imágenes**: todas usan `facturacion-commons`, y las actuales no traen V13 (firma), V22 (identidad), `perms` ni `PurgaLimites`.
   - Frontend: `cd facturacion-frontend && npm start` (Node 24.15.0) → http://localhost:4200.
2. **Probar, en este orden**:
   1. Emisión por api-key hasta `NOTIFICADO`: que nada se haya roto.
   2. *Nueva factura* desde el navegador, con la empresa marcada como agente de retención y RIMPE (leyendas en pantalla y en el RIDE).
   3. Un usuario con DENEGAR `inventario:write` recibe 403 `GEN-403-007` al crear un ítem (colección Postman, carpeta 4). Quitar la excepción después.
   4. `micro-clientes` con `clientes:write` y con solo lectura.
   5. inventario y consulta de comprobantes en el navegador (sección 8).
   - Ojo: "Reenviar correo" envía un correo real; avisar antes de usarlo.
3. **Commit** de lo probado, cuando el usuario lo pida.
4. **Lo siguiente por construir**:
   - `micro-catalogos-sri`: catálogos con el token de plataforma (super admin).
   - `micro-operaciones-sri`: comprobantes atascados o rechazados y reenvío de notificaciones fallidas (ver PLAN_FRONTEND, tabla de micros).
   - Reportes: mostrar `valorTotal` en la valoración del inventario (la API lo devuelve junto a la página; hoy la pantalla solo lista los ítems).
   - Usuarios: pedir el alcance (establecimiento y punto) también al agregar un usuario; hoy solo se fija al cambiar su rol (la API del alta ya lo acepta).
   - `npm start` no recompila `comun`: tras cambiar `comun/src` hay que correr `npm run build` en `comun` (los micros lo consumen desde `comun/dist`). Decidir si `start` lo hace solo.
   - CORS en desarrollo: `CORS_ORIGINS` solo admite 4200, 3000 y 5173. Un micro abierto solo en su puerto (`dev:solo`, 4201–4209) recibe `403 CORS Rejected - Invalid origin`; dentro del shell (4200) no hay problema. Ampliar la lista solo si se va a usar `dev:solo` contra los servicios.
   - Contabilidad: la Fase 0 está escrita y probada con pruebas unitarias (sección 9); falta correrla contra Kafka y Postgres reales y la Fase 1 (`contabilidad-service`), que espera las preguntas al dueño del producto.

## 1. Cómo retomar en otra computadora

Requisitos: Docker Desktop (unos 12 GB libres para Docker si usas Harbor y monitoreo), Git Bash, `perl`, `kubectl`, JDK 21 y Maven. En Windows no hay `python`: los scripts usan `perl`.

```bash
git clone https://github.com/ingcharles/docker-kafka.git          && git -C docker-kafka checkout facturacion_api_manager_01_12_2026
git clone https://github.com/ingcharles/facturacion-despliegue.git && git -C facturacion-despliegue checkout facturacion_api_manager_01_12_2026
```

Lo que **no** viaja y hay que rehacer (todo es local de la otra máquina):
- **Datos**: la base de Postgres y Kafka de desarrollo. Hay que levantarlos (`facturacion-despliegue/LEVANTAR_TODO.md`, sección 2) y volver a crear: la empresa `1722039953001`, subir su certificado `.p12`, el usuario `dev-prueba@example.com` con rol `ADMIN` y una api-key de WSO2 (`perl wso2/scripts/configurar-wso2.pl desarrollo-local`).
- **Secretos reales** de `env/desarrollo.secretos.env` si difieren de los versionados (SMTP, `P12_PASSWORD`). Nunca van a git.
- **Secuenciales del SRI**: en una base nueva los contadores arrancan en 1 y el SRI responde `ERROR SECUENCIAL REGISTRADO` para los tipos que ya usó. En la base anterior se subieron por SQL a 500 los de guía de remisión, retención y liquidación de compra (`comprobantes.secuencial_comprobante.ultimo_secuencial`); los de factura y notas iban en ~125, ~31 y ~27. Hay que subirlos por encima del último número registrado.
- **Variables de la red de esta oficina** (no aplican a otra red): `DNS_UPSTREAM="10.2.0.202 10.2.0.86"` y `SRI_CIDR_LOCAL=10.1.0.0/16`. La red de esta oficina además corta el TLS hacia el SMTP de Gmail (ver 2.1).
- `scripts/ejemplos/e2e-seis-tipos.sh` emite los 6 tipos por el gateway. Toma la api-key de WSO2 de `WSO2_API_KEY` o de `wso2/.local/api-key-desarrollo-local.txt` y exige `DEST=<correo>` o `SIN_CORREO=1` (no envía correo).

## 2. Pendientes de verificación (lo más cercano)

### 2.1 Prueba del correo real — requiere otra red
Hasta ahora **no se ha enviado ningún correo en esta etapa**. Desde la red de la oficina el TLS hacia el SMTP falla (`ClosedChannelException`, errno 10054). Con otra red:
1. Emitir una **guía de remisión con `destinatarios[].correo`** y comprobar que cada destinatario guarda su correo (columna `destinatario_guia_remision.correo`, migración V24) y que llega el correo con el RIDE y el XML.
2. Reenviar las sagas que quedaron en `NOTIFICACION_FALLIDA` (eran 16 el 2026-12-02): `POST /sagas/reenviar-notificaciones`.
3. **Avisar antes de enviar** cualquier correo real.

### 2.2 Escaneo de vulnerabilidades (Trivy)
Primer escaneo completo (2026-12-03, imágenes anteriores): `topic-init` 6 críticas y 88 altas; cada servicio 0 críticas y 12 altas.

Corregido el 2026-12-03 y subido a Harbor (rama `desarrollo` del git local): Quarkus 3.40.1 → 3.40.2 en los 8 `pom.xml`; `RUN apk upgrade --no-cache` en la etapa final de cada Dockerfile; `topic-init/Dockerfile` propio con `apache/kafka:4.4.0` + `apk upgrade` (la 4.4.1 no existe; las 3.9.x traen `netty` crítico sin arreglo); `owasp-java-html-sanitizer` 20240325.1 → 20261110.1. `mvn -B package`: 495 pruebas, 0 fallos. Resultado en Harbor: **0 críticas y 0 altas** en las 8 imágenes nuevas (los 7 servicios con 2 medias; `topic-init` con 0 hallazgos). `topic-init` reemplaza `snappy-java` 1.1.10.7 por 1.1.10.12 y `lz4-java` 1.11.2 por 1.15.0 (los jar se bajan de Maven Central con `ADD --checksum` SHA-256; al subirlos hay que cambiar el hash en `topic-init/Dockerfile`); se probó producir y consumir con compresión lz4 y snappy contra el broker.

El Harbor local conserva ya una sola versión por repositorio (la auditoría del 2026-12-03 muestra 26 borrados con la cuenta `admin` y 72 de `harbor-jobservice`).

Bloqueo de imágenes vulnerables: `HARBOR_BLOQUEAR_VULNERABLES=critica|alta|media|baja|no` (exige `HARBOR_ESCANEO=1`) en `configurar-harbor.sh` y `flujo-local.sh`; en el Harbor local quedó en `alta`. Probado: con `media` Harbor responde 412 al bajar el manifiesto amd64 de `comprobantes-service` (2 medias) y con `alta` 200. El índice multiplataforma siempre baja: el bloqueo actúa sobre el manifiesto de la plataforma.

Retención por defecto (`HARBOR_RETENCION=recomendada`): `desarrollo` 5, `pruebas` 10, `produccion` 20. **Sin resolver:** la simulación y la ejecución real (2026-12-03 01:00) informan `total=1 conserva=1` por repositorio aunque había 4 imágenes `desarrollo-*`: no está probado que la retención borre por sí sola. Comprobarlo publicando más de 5 versiones en `desarrollo` (punto 2.4).

Reescaneo: `REGISTRO_MODO=harbor HARBOR_ESCANEO=1 ESCANEO_REINTENTAR=1 ./flujo-local.sh escaneo`.

### 2.3 Integraciones de `flujo-local.sh`
Probadas el 2026-12-03 en una corrida de `bajar` + `subir`: la caché de Trivy se conserva (3,3 GB en `/data/trivy-adapter/trivy`; solo se borran los reportes), y `HARBOR_RETENCION`, `HARBOR_GC` y `HARBOR_BLOQUEAR_VULNERABLES=alta` se aplican dentro de `subir`.

Sin probar todavía:
- `MONITOREO=1 ./flujo-local.sh subir`: k3s se cayó por falta de memoria mientras importaba las imágenes del chart (Docker Desktop usaba 11,7 GB y Windows quedó con 1,6 GB libres).
- Las descripciones de las imágenes aplicadas dentro de `ci` (`descripcion_de_las_imagenes`).
- `bajar` dice que vuelve a arrancar los servicios de compose, pero los 8 servicios de la aplicación siguen detenidos si ya lo estaban antes de `subir`.

### 2.4 Reconstruir el entorno local de Kubernetes
Corrida del 2026-12-03 detenida a la mitad por falta de memoria. `subir` dejó listos Harbor (escaneo y bloqueo en `alta`), las cuentas robot, la retención, la GC, Gitea, k3s, ArgoCD, los secretos y la aplicación `desarrollo`; faltan `ci desarrollo`, el escaneo, el monitoreo y comprobar que la retención borre sola (publicar más de 5 versiones en `desarrollo`).

Estado en que quedó el equipo: el contenedor `k3s-flujo` detenido (`docker start k3s-flujo` lo retoma con lo ya creado), el monitoreo de compose detenido (`docker start` de los contenedores `facturacion-electronica-ec-*` de grafana, prometheus, loki, alloy, alertmanager y los exportadores) y WSO2 apagado. Antes de repetir: liberar memoria (cerrar aplicaciones o subir el límite de Docker Desktop) y, si no alcanza, correr el monitoreo al final con `./flujo-local.sh monitoreo`. Al recrear se pierden los port-forward de WSO2. Orden en `facturacion-despliegue/LEVANTAR_TODO.md`, sección 3:
```bash
./flujo-local.sh subir && ./flujo-local.sh ci desarrollo && ./flujo-local.sh monitoreo
bash docker-kafka/wso2/scripts/exponer-servicios-k3s.sh &        # y reconfigurar WSO2
```

## 3. Despliegue real (no probado)

| Pendiente | Detalle |
|---|---|
| Marcadores `CAMBIAR-…` y `dominio-por-definir` | `overlays/<ambiente>/` (3 en desarrollo, 4 en pruebas y producción), `env/produccion.env` (5) y `wso2/env/pruebas.env` y `produccion.env` (4 cada uno): datos reales de cada ambiente |
| Harbor en un servidor propio | `./install.sh --with-trivy` con certificado válido y luego `harbor/configurar-harbor.sh` (`LEVANTAR_TODO.md`, 4.1). Probado solo en local, sin TLS |
| RKE2 real (3 servidores de control + agentes), StorageClass (Longhorn), IP del balanceador, ArgoCD | README del repositorio de despliegue |
| Ingress nginx y dominios/TLS (`facturacion-tls`, `grafana-tls`) | solo existe en el clúster real; en k3s las aplicaciones quedan `Progressing` |
| CI real: GitHub Actions (o GitLab) con variables, secretos y *environments* con aprobación; protección de ramas | no se ha corrido contra GitHub ni GitLab reales |
| WSO2 real | completar los `CAMBIAR-` de `wso2/env/pruebas.env` y `produccion.env` y la IP del gateway en `whitelist-source-range` |
| Retención y GC de Harbor en producción | revisar con `--simular-retencion` y `--simular-gc` antes de confiar en ellas |
| Probar resiliencia: apagar un nodo de trabajo, uno de control y un broker | tarea 11 del README de despliegue |

## 4. Código (auditoría 15 factores / SOLID, ítems que no se aplicaron)

Detalle en `documentacion/AUDITORIA_15_FACTORES_SOLID.md`.
- **A5** (construir una sola vez y promover el digest entre ambientes): descartado; cada ambiente construye.
- OpenTelemetry (necesita un colector).
- El formateo de montos se repite en 4 clases con criterios distintos de `null`: unificarlo cambia lo que muestran el RIDE y los correos.
- Nombres con abreviaturas que reflejan etiquetas del SRI (`docSustento`, `impuestosDocSustento`…): no se renombraron.

## 5. Decisiones abiertas

- **Correo de la guía**: hoy el correo de cada destinatario se guarda en su fila y el conjunto (máx. 3, sin repetir) va a `comprador_correo`, que es lo único que lee la notificación. Si se quiere un correo distinto a cada destinatario, hay que cambiar el evento `ComprobanteAutorizado` y `notificacion-service`.
- **Webhooks de Harbor, tags inmutables y Argo Rollouts**: descartados (el flujo es por Git, los tags del CI son únicos y los manifiestos usan digest).
- **Proyecto `library` de Harbor**: viene por defecto y está vacío; borrarlo solo con confirmación.

## 6. Frontend

Rama `facturacion_integracion_frontend_07_12_2026`. Lo no probado está en la sección 8. El estado más reciente y el orden para retomar están en la sección 0. Plan, decisiones y pendientes en [`PLAN_FRONTEND.md`](PLAN_FRONTEND.md) (secciones 11 y "Hecho (2026-12-08)"). Lo más cercano: probar en el navegador inventario, emisión y consulta contra los servicios levantados. `agenteRetencion` y `regimenRimpe` ya están en la empresa (firma V13) y en las pantallas de datos de la empresa y de factura, sin probar en el navegador. El token web lleva `perms` y los servicios exigen `<modulo>:write` al escribir (ARQUITECTURA.md, sección 8); probado con pruebas unitarias, falta probarlo con los servicios levantados (un usuario con DENEGAR `inventario:write` debe recibir 403 `GEN-403-007` al crear un ítem, y la emisión por api-key debe seguir igual).

## 7. Qué hay hecho y probado (para no repetirlo)

- 6 tipos de comprobante `AUTORIZADO` por el SRI de pruebas, por el gateway WSO2 hacia pods en k3s con imágenes de un Harbor real, sin correo.
- Harbor real con dos cuentas robot (`ci` publica, `nodos` solo baja), escaneo al subir, retención por prefijo de ambiente y GC (probadas con simulación), descripciones por imagen.
- Monitoreo con ArgoCD (Prometheus, Grafana, Loki, exportadores) y proyecto aparte `monitoreo`.
- Auditoría aplicada el 2026-12-03: RIDE generado fuera de la transacción (A2), purga del outbox y del inbox (`PurgaMensajeria`, A4), mensajes de Kafka de hasta 3 MiB (`max.request.size` y `max.message.bytes`, M3), `SerializadorJson`, `TipoImagen` y `FechasSri.formatearFechaHoraIso` en `facturacion-commons`, `@Retry` del SRI documentado y comparación de objetos con `equals` (regla en `CLAUDE.md`).
- Regresión completa: `mvn -B install` de los 8 módulos, 510 pruebas, 0 fallos.
- Documentación: `facturacion-despliegue/LEVANTAR_TODO.md` (orden, comandos y banderas), `pruebas-locales/README.md` y `harbor/configurar-harbor.sh --help`.

## 8. Frontend: lo que NO se ha probado (2026-12-06)

Probado en Chrome con datos reales: shell + `cuenta-usuario`, `administracion-accesos` y `configuracion-empresa` (carga por Native Federation, Angular compartido una sola vez, token de la empresa activa). Todo lo siguiente está **sin probar**:

- **configuracion-empresa**: guardar el formulario de datos desde la pantalla (la API sí se probó por curl con los mismos cuerpos); subir un `.p12` y un logo reales; ver un certificado vigente, por vencer (30 días) y vencido; revocar el certificado; crear/editar un punto de emisión desde la pantalla; el color del RIDE (PATCH→POST) desde la pantalla; usar la pantalla con un rol LECTURA u OPERADOR.
- **administracion-accesos / Usuarios**: ahora toma la empresa activa del shell (ya no pide el RUC). Probado solo con lint/tests; falta verlo en el navegador, incluido el cambio de empresa en la barra superior (el shell vuelve a montar el micro) y el caso "sin empresa activa".
- **Native Federation en producción**: imagen nginx, CSP (`script-src 'self'` frente al import map), carga de `remoteEntry.json` por la CDN/nginx, y el riesgo de optimización de chunks de Angular 22 con singleton (`NG_BUILD_OPTIMIZE_CHUNKS=0`).
- **Generador del skill**: `init` completo con Federation (solo `add` se probó, y funcionó tras corregir `@22`).
- **Micros**: que el shell recuerde la empresa activa al recargar, avisos tipo toast.
- **Otros**: pantallas con el menú vacío (usuario sin permisos), expiración del token de empresa (30 min) con renovación automática en una sesión larga, `dev:solo` sin shell.

- **inventario, emision-comprobantes y consulta-comprobantes** (2026-12-08): solo lint, pruebas y build; falta usarlos en el navegador contra los servicios. En consulta, "Reenviar correo" envía un correo real (la red de la oficina corta SMTP) y "Registrar anulación" exige ADMIN.
- **clientes** (2026-12-08): solo lint, pruebas y build; falta usarlo en el navegador (con `clientes:write` y con solo lectura) y aplicar la migración V22 de identidad.
- **reportes, usuarios y alcance, formularios en rejilla** (2026-12-09): solo lint, pruebas y build; falta verlos en el navegador con una cuenta (reportes con rango de 366 días y sin datos, valoración e inventario, rol LECTURA; alcance al cambiar el rol; los 19 formularios en dos columnas y en pantalla angosta). No hay cuenta de prueba entregada: hay que crear una o recibirla.

Micros que faltan (uno por funcionalidad, no se agrupan): catalogos-sri y operaciones-sri (reportes ya está, 2026-12-09; falta verlo en el navegador). El comprador ya se busca entre los clientes en *Nueva factura*; la asociación usuario ↔ establecimiento ↔ punto de emisión está en *Usuarios* (administracion-accesos).

## 9. Contabilidad: cuántos microservicios

Según `DISENO_SISTEMA_CONTABLE.md` son **siete** en total, construidos por fases (el diseño recomienda empezar por uno, pero cada uno es independiente):

| Fase | Servicio | Qué lleva |
|---|---|---|
| 0 | cambios en `comprobantes-service` | **Hecho en código (2026-12-09)**: eventos `ComprobanteContabilizable` y `ComprobanteAnulado`, totales de control diarios, comando `REPUBLICAR_CONTABLE`, tópicos nuevos; detalle en ARQUITECTURA 6.7 (no es un servicio nuevo) |
| 1 | `contabilidad-service` | plan de cuentas, ejercicios/periodos, asientos y reversos, reglas de contabilización, libros y estados, pendientes, conciliación con facturación |
| 2 | `compras-service`, `impuestos-service` | compras y retenciones recibidas; formularios 103/104 y ATS |
| 3 | `cartera-service`, `tesoreria-service` | CXC/CXP y anticipos; bancos, caja chica, conciliación |
| 4 | `activos-fijos-service`, `nomina-service` | depreciación; roles de pago |

Contabilidad no entra a la saga ni al orquestador: consume eventos Kafka con inbox. Antes de la Fase 1 hay 9+ preguntas abiertas para el dueño del producto (sección 7 del diseño) y una validación de las reglas de cuentas con un contador. **Estado:** la Fase 0 está hecha (sin probar contra servicios levantados); la Fase 1 no está iniciada.
