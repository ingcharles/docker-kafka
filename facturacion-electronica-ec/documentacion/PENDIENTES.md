# Estado del proyecto y pendientes

Cubre los dos repositorios: `docker-kafka` (código, este) y `facturacion-despliegue` (Kubernetes, ArgoCD, Harbor). Las notas de memoria de Claude Code son locales de cada máquina y no viajan con el repositorio: lo que importa está aquí. Diseño técnico en `ARQUITECTURA.md`; frontend en `FRONTEND.md`.

## 1. Qué existe

| Área | Contenido |
|---|---|
| Backend | 7 servicios Quarkus (`identidad`, `firma-electronica`, `inventario`, `comprobantes`, `sri-conector`, `notificacion`, `facturacion-orchestrator`) y `facturacion-commons`; 6 tipos de comprobante, saga por Kafka con outbox/inbox, descuento de inventario por reserva, notificación por correo, catálogos del SRI en base de datos, límites de uso por usuario y empresa, planes prepago con cupo de emisión, pagos y factura automática (ARQUITECTURA 7.13, apagado por defecto) |
| Frontend | Shell y 5 micros Angular 22 (`administracion`, `inventario`, `ventas`, `super-administracion`, `operaciones`) que agrupan 12 módulos del menú; qué micro dibuja cada módulo está en `mfes.json`, no en la base (`FRONTEND.md`) |
| Contabilidad | Fase 0 en `comprobantes-service`: eventos `ComprobanteContabilizable` y `ComprobanteAnulado`, totales de control diarios, comando `REPUBLICAR_CONTABLE`, tópicos nuevos (ARQUITECTURA 6.7). Diseño de los 7 servicios en `DISENO_SISTEMA_CONTABLE.md` |
| Despliegue | Compose por ambiente (`env/`), manifiestos y ArgoCD en `facturacion-despliegue`, Harbor con escaneo y bloqueo, monitoreo (Prometheus, Grafana, Loki, Alloy), gateway WSO2 como código (`wso2/`) |

## 2. Qué está verificado

- **Pruebas de integración:** `mvn -B clean verify -DskipITs=false` levanta Postgres y Kafka con Testcontainers: los 7 servicios aplican sus migraciones y quedan listos, y el segundo factor se recorre de punta a punta en `identidad`. JaCoCo deja el reporte de las pruebas unitarias en `target/site/jacoco`; la cobertura es baja en `firma-electronica`, `sri-conector`, `inventario` e `identidad`.
- **Respaldos en desarrollo:** activados y con restauración probada (`postgres/scripts/probar-restauracion.sh`); el repositorio es local (mismo disco).
- **Backend:** `mvn -B package` sin fallos (commons 130 pruebas, identidad 75, inventario 39, orquestador 47, comprobantes 251 y los demás servicios); Flyway aplica las migraciones al arrancar.
- **Emisión punta a punta:** los 6 tipos de comprobante llegan a `AUTORIZADO` en el SRI de pruebas por el gateway WSO2 hacia pods en k3s con imágenes de un Harbor real, sin correo (`scripts/ejemplos/e2e-seis-tipos.sh`).
- **Frontend:** lint, pruebas y build en verde en `comun`, `ui`, el shell y los 4 micros; el shell con `cuenta-usuario`, `administracion-accesos` y `configuracion-empresa` probado en un navegador con datos reales.
- **Catálogos del historial y leyenda RIMPE** (migraciones `V40` de comprobantes y `V43` de identidad, más `V41` con el tono de los colores): aplicadas en la base de desarrollo; falta probar las pantallas con datos.
- **Harbor:** dos cuentas robot (`ci` publica, `nodos` solo baja), escaneo al subir, bloqueo de imágenes vulnerables en `alta`, retención por prefijo de ambiente (`desarrollo` 5, `pruebas` 10, `produccion` 20) y recolección de basura (con simulación), descripciones por imagen. Las 8 imágenes tienen 0 críticas y 0 altas; `topic-init` usa `apache/kafka:4.4.0` con `snappy-java` 1.1.10.12 y `lz4-java` 1.15.0 (los jar se bajan de Maven Central con `ADD --checksum` SHA-256: al actualizarlos se cambia el hash en `topic-init/Dockerfile`).
- **Monitoreo y flujo local:** ArgoCD con proyecto aparte `monitoreo`; `flujo-local.sh` conserva la caché de Trivy y aplica `HARBOR_RETENCION`, `HARBOR_GC` y `HARBOR_BLOQUEAR_VULNERABLES` dentro de `subir`.

## 3. Qué existe pero no se ha verificado

- **Planes y cupos:** `PlanesIT` recorre contratar, pagar, facturar, emitir, agotar el cupo, devolverlo y anular contra Postgres y Kafka. Falta ver las pantallas en el navegador (Suscripciones y pagos, Planes, Mi plan), que la factura de un plan llegue a `AUTORIZADO` en el SRI de pruebas con la empresa emisora real y volver a importar el contrato en WSO2 (`configurar-wso2.pl`).
- **Segundo factor:** probado contra la API en pruebas de integración; las pantallas del shell tienen pruebas y build en verde pero no se recorrieron en un navegador con una aplicación de autenticación real. Está apagado en los tres ambientes.
- **Catálogos en pantalla:** los combos de los micros contra la API (`GET /catalogos/tipo_comprobante` y `tipo_identificacion` responden con token web).
- **Permisos en el token web:** con DENEGAR `inventario:write` crear un ítem da 403 `GEN-403-007`; falta comprobar que la emisión por api-key sigue igual mientras la excepción está puesta.
- **Contabilidad Fase 0** contra Kafka y Postgres reales: los 4 tópicos contables no se han creado en el broker de Compose (hay que volver a correr `topic-init`) ni existen en los manifiestos de `facturacion-despliegue`; `REPUBLICAR_CONTABLE` no se ha probado de punta a punta.
- **Correo real:** la red de la oficina corta el TLS hacia el SMTP (`ClosedChannelException`, errno 10054). Con otra red hay que emitir una guía con `destinatarios[].correo` (columna `destinatario_guia_remision.correo`), comprobar que llega el correo con RIDE y XML y reenviar las sagas en `NOTIFICACION_FALLIDA` (`POST /sagas/reenviar-notificaciones`). Avisar antes de enviar un correo real.
- **Super administración en el navegador:** el micro `super-administracion` (catálogos del SRI, roles y permisos, menú y pantallas) tiene lint, pruebas y build en verde y la API de columnas, el menú y los datos del sustento responden, pero no se abrió en un navegador con un super administrador real (hace falta una cuenta en `usuario_rol_plataforma`: `scripts/rol-plataforma.sh otorgar <correo>`; con un usuario normal el módulo no aparece y el token de plataforma responde 403). La lectura de catálogos con el token de plataforma (`@PermiteSuperAdmin`, sin empresa activa) tiene pruebas pero no se probó contra el servicio levantado. Las migraciones `V26` de identidad y `V31` de comprobantes están aplicadas en el entorno local.
- **Pantallas recientes en el navegador:** guía de remisión, retención con los códigos de renta, selector de empresa de las api-keys, entrada, ajuste y traspaso del kárdex, combos de bodega con la principal elegida y el marcador «Seleccione...»; todas con pruebas y build en verde, pero sin recorrer con un usuario real (`FRONTEND.md`, sección 10). La emisión de una guía y de una retención hasta `AUTORIZADO` tampoco se ha vuelto a probar con los brokers de Kafka de desarrollo detenidos (salen con código 137 por memoria; se arrancan con `docker start`).
- **CORS** real desde el navegador en pruebas y producción.
- **Micros agrupados en el navegador:** `administracion` y `ventas` (módulos como cortes de un solo micro, el shell que elige el micro por `mfes.json`, el token de sesión para identidad y el de empresa para las demás APIs) tienen lint, pruebas y build en verde pero no se abrieron en un navegador con datos reales.
- **Frontend:** lista completa en `FRONTEND.md`, sección 10.
- **`flujo-local.sh`:** `MONITOREO=1 ./flujo-local.sh subir` (k3s se cae por memoria al importar las imágenes del chart; con poca memoria libre se corre `./flujo-local.sh monitoreo` al final), las descripciones de imágenes dentro de `ci` y que `bajar` vuelva a levantar los servicios de compose que ya estaban detenidos. La retención de Harbor informa `total=1 conserva=1` por repositorio con 4 imágenes `desarrollo-*`: no está probado que borre sola (publicar más de 5 versiones en `desarrollo`).

- **Micro `operaciones` (sagas y correos fallidos):** lint, 22 pruebas y build en verde; sin abrir en un navegador con la empresa activa. El permiso `operaciones:write` lo tienen OPERADOR y ADMIN: el botón de reenvío masivo de `micro-ventas` sigue pidiendo `consulta-comprobantes:write`.
- **Acceso a datos con Panache:** la API de accesos de identidad (roles, permisos, módulos, opciones y menú) se probó en vivo; faltan las excepciones por persona (guardar y eliminar), que necesitan una empresa asociada. Los catálogos de comprobantes (`CatalogoRepositoryImpl`: lectura, alta, cambio, estado, 409 por clave repetida, decimales y fechas) y el subselect de las colecciones del comprobante se probaron en vivo: listar 50 comprobantes hace 6 consultas (comprobante y su total, detalles, impuestos, destinatarios y pagos) sin importar cuántas filas haya.

## 4. Qué no existe

- **Mensajes de validación en español:** `quarkus.default-locale=es` está en los 7 servicios; solo inventario e identidad se reconstruyeron con él.
- **Sin recorrer en el navegador:** Ver RIDE (se corrigió el import del worker de PDF.js), impresión del RIDE y del ticket, alta de empresas, submenú de catálogos, columnas IVA y Total del detalle, el diálogo con el error propio.

- **Cobro en línea de los planes** (tarjeta por PayPhone o Datafast): necesita una cuenta con el proveedor; hoy el super administrador registra el pago a mano. Tampoco hay renovación automática ni aviso de cupo o vigencia por terminar.
- **Contabilidad Fase 1 en adelante:** `contabilidad-service` (plan de cuentas, periodos, asientos y reversos, reglas, libros y estados, conciliación), `compras-service`, `impuestos-service`, `cartera-service`, `tesoreria-service`, `activos-fijos-service`, `nomina-service`. Contabilidad no entra a la saga: consume eventos con inbox. Antes de la Fase 1 hay preguntas abiertas para el dueño del producto (sección 7 del diseño) y una validación de las reglas de cuentas con un contador.
- **OpenTelemetry** (necesita un colector).


## 5. Despliegue real (no probado)

| Pendiente | Detalle |
|---|---|
| Marcadores `CAMBIAR-…` y `dominio-por-definir` | `overlays/<ambiente>/` (3 en desarrollo, 4 en pruebas y producción), `env/produccion.env` (5) y `wso2/env/pruebas.env` y `produccion.env` (4 cada uno): datos reales de cada ambiente |
| Harbor en un servidor propio | `./install.sh --with-trivy` con certificado válido y luego `harbor/configurar-harbor.sh` (`LEVANTAR_TODO.md`, 4.1); probado solo en local, sin TLS |
| RKE2 real (3 servidores de control + agentes), StorageClass (Longhorn), IP del balanceador, ArgoCD | README del repositorio de despliegue |
| Ingress nginx y dominios/TLS (`facturacion-tls`, `grafana-tls`) | solo existe en el clúster real; en k3s las aplicaciones quedan `Progressing` |
| Frontend en Kubernetes: hosts `app-…`, `administracion-…`, `ventas-…`, `inventario-…` y `super-administracion-…` y `operaciones-…` de `ingress-frontend.yaml` (con `dominio-por-definir`), secreto TLS `facturacion-frontend-tls` y las URL de los ConfigMaps de cada overlay | los manifiestos y el CI existen y compilan con `kustomize`, pero no se han desplegado en un clúster ni se ha corrido el pipeline; hay que reemplazar los dominios |
| Llamadas del navegador al API con WSO2 | el frontend no envía la cabecera `ApiKey` que exige el gateway, y el Ingress del API solo admite IP privadas (`whitelist-source-range`): decidir si el navegador llama al gateway con una api-key de la aplicación cliente o a otro Ingress sin WSO2 |
| CI real | GitHub Actions (o GitLab) con variables, secretos y *environments* con aprobación; protección de ramas; no se ha corrido contra GitHub ni GitLab reales. El job de GitLab solo corre las pruebas unitarias (su imagen no tiene Docker) |
| Integración de la rama | el CI solo se dispara en `desarrollo`, `pruebas` y `produccion`; Dependabot (`.github/dependabot.yml`) solo actúa cuando el archivo esté en la rama por defecto |
| Respaldos en pruebas y producción | endpoint y bucket S3 y `RESPALDO_CIFRADO_CLAVE` reales (vacía, los respaldos van sin cifrar) |
| Seguridad de red | Postgres, brokers, Kafka UI y las APIs publican sus puertos en todas las interfaces |
| Aislamiento entre empresas en `identidad` | sin una revisión con pruebas de dos empresas |
| Límite de login por IP detrás del gateway | comprobar que WSO2 reenvía `X-Forwarded-For` y activar `PROXY_REENVIA_IP` |
| WSO2 real | completar los `CAMBIAR-` de `wso2/env/pruebas.env` y `produccion.env` y la IP del gateway en `whitelist-source-range` |
| Retención y GC de Harbor en producción | revisar con `--simular-retencion` y `--simular-gc` antes de confiar en ellas |
| Resiliencia | apagar un nodo de trabajo, uno de control y un broker (tarea 11 del README de despliegue) |
| Entorno local de Kubernetes | `subir` deja listos Harbor, cuentas robot, retención, GC, Gitea, k3s, ArgoCD, secretos y la aplicación `desarrollo`; faltan `ci desarrollo`, el escaneo y el monitoreo. Orden en `facturacion-despliegue/LEVANTAR_TODO.md`, sección 3: `./flujo-local.sh subir && ./flujo-local.sh ci desarrollo && ./flujo-local.sh monitoreo`, luego `bash docker-kafka/wso2/scripts/exponer-servicios-k3s.sh &` y reconfigurar WSO2 (al recrear se pierden los port-forward) |

## 6. Código: ítems de la auditoría que no se aplican

Detalle en `AUDITORIA_15_FACTORES_SOLID.md`.
- **A5** (construir una sola vez y promover el digest entre ambientes): descartado; cada ambiente construye.
- El formateo de montos se repite en 4 clases con criterios distintos de `null`: unificarlo cambia lo que muestran el RIDE y los correos.
- Nombres con abreviaturas que reflejan etiquetas del SRI (`docSustento`, `impuestosDocSustento`…): no se renombran.

## 7. Decisiones abiertas

- **Correo de la guía:** el correo de cada destinatario se guarda en su fila y el conjunto (máx. 3, sin repetir) va a `comprador_correo`, que es lo único que lee la notificación. Un correo distinto a cada destinatario exige cambiar el evento `ComprobanteAutorizado` y `notificacion-service`.
- **Super administración:** ver `FRONTEND.md`, sección 11. Quién es super administrador sale de la base (`identidad.usuario_rol_plataforma`, V41); en desarrollo no hay ninguno: `./scripts/rol-plataforma.sh otorgar <correo>` para ver el módulo.
- **Códigos de renta (`comprobantes.retencion`, migración V35):** los 127 códigos son los de la tabla de porcentajes del SRI que entregó el dueño del producto y no hay que contrastarlos. Donde el SRI publica varios porcentajes (lista por convenio, «varios porcentajes», rangos) la fila lleva un mínimo y un máximo (`porcentaje_maximo`, V34) y se admite cualquier valor entre ambos, más permisivo que el SRI; exigir solo los valores publicados pide una fila por cada uno.
- **Precios de los planes:** los cinco planes que siembra la migración V47 están inactivos y sus precios y cupos son de ejemplo; el dueño del producto los fija en Catálogos > Planes.
- **Alta de empresas:** solo la hace el super administrador (`POST /empresas` es `@SoloSuperAdmin`); no se verifica la propiedad del RUC porque nadie más puede registrarlo. Después da acceso al administrador del cliente.
- **Descartados:** webhooks de Harbor, tags inmutables, Argo Rollouts y réplicas o balanceador en Compose (la alta disponibilidad ya está en Kafka y Postgres); mostrar el nombre de los roles en el selector del shell (sigue mostrando el código) y las pruebas de punta a punta del frontend con Playwright; pasar la lista de reportes a un catálogo (cada reporte ya es una opción de menú; en el código quedan sus columnas y filtros). El proyecto `library` de Harbor viene por defecto y está vacío; se borra solo con confirmación.

## 8. Levantar y probar en otra computadora

Requisitos: Docker Desktop (unos 12 GB libres para Docker con Harbor y monitoreo), Git Bash, `perl`, `kubectl`, JDK 21, Maven y Node `^24.15.0`. En Windows no hay `python`: los scripts usan `perl`. Si Docker no arranca, comprobar que la virtualización esté activa (`(Get-CimInstance Win32_Processor).VirtualizationFirmwareEnabled` debe ser `True`; se activa VT-x/AMD-V en la BIOS) y correr `wsl --install --no-distribution`; `docker version` debe mostrar la sección *Server*.

```bash
git clone https://github.com/ingcharles/docker-kafka.git
git clone https://github.com/ingcharles/facturacion-despliegue.git
```

1. **Kafka HA:** `cd kafka && docker compose --env-file env/desarrollo.env -f docker-compose.ha.yml up -d` (el compose de 1 nodo no sirve con `desarrollo.env`).
2. **Servicios:** `cd facturacion-electronica-ec && ./scripts/compose.sh desarrollo up -d --build` (reconstruye las 7 imágenes: todas usan `facturacion-commons`). Un servicio suelto: `./scripts/compose.sh desarrollo up -d --build --no-deps <servicio>`.
3. **Frontend:** `cd facturacion-frontend && npm start` → http://localhost:4200.

Lo que no viaja con el repositorio y hay que rehacer:
- **Datos:** la base de Postgres y Kafka de desarrollo. Crear la empresa `1722039953001`, subir su certificado `.p12`, un usuario `ADMIN` (`dev-prueba@example.com`) y una api-key de WSO2 (`perl wso2/scripts/configurar-wso2.pl desarrollo-local`).
- **Secretos:** `env/desarrollo.secretos.env` si difiere del versionado (SMTP, `P12_PASSWORD`). Nunca van a git.
- **Secuenciales del SRI:** en una base nueva los contadores arrancan en 1 y el SRI responde `ERROR SECUENCIAL REGISTRADO` para los tipos que ya usó; hay que subir `comprobantes.secuencial_comprobante.ultimo_secuencial` por encima del último número registrado (por SQL).
- **Red de la oficina:** `DNS_UPSTREAM="10.2.0.202 10.2.0.86"` y `SRI_CIDR_LOCAL=10.1.0.0/16` no aplican a otra red.
- `scripts/ejemplos/e2e-seis-tipos.sh` emite los 6 tipos por el gateway: toma la api-key de WSO2 de `WSO2_API_KEY` o de `wso2/.local/api-key-desarrollo-local.txt`, exige `CLAVE_USUARIO`, y `DEST=<correo>` o `SIN_CORREO=1` (no envía correo).

- **Bodegas:** el SQL nuevo (upsert de existencias, índice de una sola principal, cantidades no negativas, traspasos) se probó contra Postgres y la migración V10 se aplicó al arrancar, pero falta recorrer en el navegador y con una api-key real: crear bodegas, entrada y ajuste en una bodega, traspaso, `existencias` y que una venta descuente de la principal. El orquestador no envía `bodegaId`, así que no hay cómo vender desde otra bodega todavía.
Orden de prueba sugerido: emisión por api-key hasta `NOTIFICADO`; *Nueva factura* desde el navegador con la empresa como agente de retención y RIMPE; DENEGAR `inventario:write` (colección Postman, carpeta 4); clientes con `clientes:write` y con solo lectura; inventario y consulta de comprobantes.
