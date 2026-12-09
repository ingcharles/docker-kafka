# Plan del frontend de facturación (Angular, shell + microfrontends)

Fecha: 2026-12-04. Rama: `facturacion_integracion_frontend_04_12_2026`.
Base: skill **`.claude/skills/microfrontend-scaffold-mejorado`** (Angular 22, capas, SOLID, 15 factores, pruebas, lint y
despliegue). El skill original `microfrontend-scaffold` queda igual, para mezclar frameworks.

Este documento es para validar **antes de construir**: módulos, tareas, orden, buenas prácticas y lo que falta en el
backend para facturar de verdad. Los puntos marcados **[DECIDIR]** necesitan respuesta.

### Decisiones tomadas (2026-12-04)

| Tema | Decisión |
|---|---|
| Skill | Versión mejorada en una carpeta nueva (`microfrontend-scaffold-mejorado`), solo Angular. |
| Angular | **22** (necesita Node ^22.22.3, ^24.15.0 o >=26; el equipo tiene 24.0.0 → hay que actualizar Node). |
| Nombres | `shell-<nombre>` y `micro-<modulo-funcion>`, en minúsculas con guion medio (sección 6). Código en español con verbo en infinitivo. |
| Telemetría | Grafana Faro → Alloy (Loki/Tempo), sin datos personales. |
| Cobertura | Mínimo 80 % en `dominio` y `aplicacion`, exigido por `ng test` y en CI. |
| Token del navegador (B1) | **Hecho (2026-12-06).** `POST /usuarios/me/empresas/{ruc}/token` emite un JWT de 30 min con los claims de una api-key (`ruc`, `rol`, `establecimiento`, `puntoEmision`). Cada miembro puede quedar acotado a **un** establecimiento y **un** punto de emisión (`PATCH /empresas/{ruc}/usuarios/{id}`); el token y las api-keys que cree lo heredan. El frontend necesita una pantalla para asociar usuario ↔ establecimiento ↔ punto de emisión. |
| CORS (B3) | **Hecho.** `http://localhost:4200` en `CORS_ORIGINS` de desarrollo y pruebas; los 7 servicios permiten `GET,POST,PUT,PATCH,DELETE` y `traceparent`. Sin probar con los servicios levantados. |
| Listados (B4) | **Hecho en el backend.** `page`, `limit`, `sort` y filtros en comprobantes, ítems, categorías, kárdex, sagas, api-keys y miembros (ver ARQUITECTURA.md sección 8, "Listados REST"). Pendiente: probar las consultas contra Postgres. |
| Colores (D4) | **Hecho en el backend.** Claves `empresa.color1` (primario, también el del RIDE) y `empresa.color2` (secundario), validadas como `#RRGGBB`, editables solo por ADMIN de la empresa. Reemplazan a `ride.color`. |
| Catálogos (D2) | **Hecho en el backend.** Solo el super admin de la plataforma (`POST /usuarios/me/token-plataforma`, correos en `SUPER_ADMIN_EMAILS`) puede editar catálogos; se eliminó `X-Catalogos-Admin-Token`. |
| OpenAPI (B11) | **Hecho.** Los GET devuelven el tipo (`Uni<T>`, `Uni<PaginadoResponse<T>>`) y las escrituras declaran el esquema de su respuesta de éxito; el documento se guarda en `target/openapi` al empaquetar. Quedan como `Response` solo las descargas binarias (XML, RIDE, logo, imágenes). |

---

## 1. Evaluación del skill original (arquitectura y buenas prácticas)

El skill original es un **generador de esqueleto**: resuelve bien la composición de micros, pero no es una guía de
arquitectura ni de desarrollo senior. **Todo lo de la columna "Lo que falta" quedó resuelto en
`microfrontend-scaffold-mejorado`** (tarea 0.3), salvo los clientes generados del OpenAPI, que dependen de B11.

| Tema | Lo que ya trae | Lo que falta |
|---|---|---|
| Composición | Web Components, `mfes.json` y `menu.json` en tiempo de ejecución, micros desplegables por separado, eventos `mfe:*` en vez de imports entre micros | Versionado del contrato de eventos y de `mfes.json` |
| Arquitectura interna del micro | Un componente raíz de ejemplo | Capas (dominio / aplicación / infraestructura / presentación), puertos con `InjectionToken`, fachadas con signals, rutas internas por pantalla |
| SOLID | — | `session.ts` mezcla configuración, almacenamiento del token, llamada HTTP y permisos (SRP); los micros llamarían `fetch` directo desde componentes (DIP); sin abstracciones para probar con dobles |
| Cliente HTTP | `getToken()` y `unauthorized()` sueltos | `HttpClient` con interceptores (token, 401, mapeo del error del catálogo, `traceparent`), clientes tipados generados del OpenAPI de cada servicio |
| Código compartido | Prohíbe importar micros entre sí (correcto) | No dice cómo compartir utilidades: falta una librería del workspace |
| Pruebas | Ninguna | Unitarias (Vitest, que Angular 21 trae por defecto), de componentes, de contrato con el OpenAPI y punta a punta (Playwright) |
| Calidad | TypeScript estricto (lo trae `ng new`) | ESLint (`angular-eslint`), Prettier, presupuestos de tamaño, cobertura mínima, convención de nombres |
| Dependencias | Instala `latest` y desactiva la auditoría (`--no-audit`) | Versiones exactas, `package-lock.json` versionado, `npm ci`, `npm audit` en CI |
| Configuración | `config.json` y `mfes.json` leídos en ejecución (bien: misma compilación para todos los ambientes) | Un solo `apiUrl` (hay 7 servicios); generar esos archivos desde variables de entorno al arrancar el contenedor |
| Empaquetado | Servidor Node de desarrollo | Dockerfile multi-etapa con nginx sin root, endpoint de salud, cabeceras de seguridad y caché |
| Seguridad | Token solo en el shell; las migas no aceptan HTML ni enlaces externos; advierte que ocultar el menú no es seguridad | CSP (solo orígenes de los micros y de las APIs), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, origen de `mfes.json` controlado, sin datos personales en consola ni en telemetría |
| Observabilidad | — | Errores del navegador y Web Vitals (Grafana Faro → Alloy/Loki, que ya existen en el monitoreo), `traceparent` hacia el backend, logs de nginx en JSON por stdout |
| Paridad dev/prod | API simulada (`mock-api.mjs`) | Correr local contra el backend real de compose; la API simulada solo para pruebas |
| Localización | Textos en español | `LOCALE_ID` `es-EC`, dinero en USD con 2 decimales, fechas en `America/Guayaquil` |
| Diseño | Responsivo, accesible (AA), tema claro y oscuro, variables CSS | Color de la empresa en tiempo de ejecución (sección 7) |
| Contenido ajeno | — | La sección "Rendición de Cuentas, CPCCS" es de otro proyecto (Keycloak, otros colores, otro shell). No está en el skill mejorado. |

## 2. Principios que se aplicarán

### 2.1 SOLID en el frontend

| Principio | Cómo se aplica |
|---|---|
| **S** Responsabilidad única | El componente solo presenta. La fachada (aplicación) orquesta un caso de uso. El adaptador solo habla HTTP. La sesión del shell se divide en configuración, almacenamiento del token, cliente de identidad y cálculo de permisos. |
| **O** Abierto/cerrado | Cada tipo de comprobante (factura, NC, ND, retención, guía, liquidación) es una estrategia registrada (formulario + validación + mapeo): agregar uno no toca los demás. El menú y los permisos salen de `menu.json` y de una tabla rol→permisos, no de `if` en el código. |
| **L** Sustitución de Liskov | Cada puerto tiene una implementación HTTP real y otra en memoria para pruebas con el mismo contrato. Las pruebas corren con cualquiera de las dos. |
| **I** Segregación de interfaces | Puertos pequeños (`LecturaComprobantes`, `EmisionComprobantes`, `DescargaDocumentos`) en vez de un `ApiService` gigante. |
| **D** Inversión de dependencias | Componentes y fachadas dependen de puertos (`InjectionToken`), no de `HttpClient` ni de `window`. El puente con el shell (`shell.ts`) también va detrás de un puerto, para que el micro corra solo. |

### 2.2 Doce factores y los tres adicionales (quince factores)

| Factor | Aplica | Cómo |
|---|:-:|---|
| I Código base | ✔ | Un repositorio (monorepo del frontend); cada micro es un desplegable propio. |
| II Dependencias | ✔ | Versiones exactas, `package-lock.json` versionado, `npm ci`; Angular idéntico en todos los micros. |
| III Configuración | ✔ | Nada de URLs en el código ni en `environment.ts`: `config.json` y `mfes.json` se generan al arrancar desde variables de entorno (`envsubst`). Una imagen sirve para desarrollo, pruebas y producción. |
| IV Servicios de respaldo | ✔ | Cada API es un recurso con URL en la configuración; cambiarla no exige recompilar. |
| V Construir, liberar, ejecutar | ✔ | Compilar una vez → imagen inmutable con etiqueta de versión → configuración por ambiente al ejecutar. `main.js` con nombre fijo solo con `Cache-Control: no-cache`; los demás archivos con hash y caché larga. |
| VI Procesos sin estado | ✔ | nginx sirve estáticos; la sesión vive en el navegador, no en el servidor. |
| VII Asignación de puerto | ✔ | Cada contenedor expone su puerto (8080, sin root). |
| VIII Concurrencia | ✔ | Réplicas horizontales en k8s; sin afinidad de sesión. |
| IX Desechabilidad | ✔ | Arranque en segundos, `/salud` para las sondas de k8s, cierre limpio de nginx. |
| X Paridad dev/prod | ✔ | En local, el mismo nginx y el backend real de compose; la API simulada solo en pruebas. |
| XI Logs | ✔ | nginx en JSON por stdout; errores del navegador por telemetría, nunca con datos personales. |
| XII Procesos de administración | ◐ | Casi no aplica: un script para publicar `mfes.json` por ambiente. |
| XIII API primero | ✔ | Clientes TypeScript generados del OpenAPI de cada servicio (`/q/openapi`); una prueba de contrato falla si el backend cambia sin avisar. |
| XIV Telemetría | ✔ | Errores y Web Vitals con **Grafana Faro → Alloy** (decidido) y `traceparent` en cada petición. Falta habilitar el receptor `faro.receiver` en Alloy. Enlazar las trazas con el backend depende de la decisión pendiente sobre OpenTelemetry. |
| XV Autenticación y autorización | ✔ | Token corto por empresa (B1), permisos por rol en el menú y validación siempre en el backend; CSP y cabeceras de seguridad. |

## 3. Lo que hay hoy en el backend (revisado en el código)

| Servicio | Ruta base | Lo que el frontend puede usar |
|---|---|---|
| identidad | `/identidad/api/v1` | `POST /usuarios` (registro), `POST /usuarios/login`, `GET/PATCH /usuarios/me`, `PATCH /usuarios/me/password`, `GET /usuarios/me/empresas`, `DELETE /usuarios/me/empresas/{ruc}`, `GET/POST/DELETE /api-keys`, `GET/POST/PATCH/DELETE /empresas/{ruc}/usuarios` |
| firma-electronica | `/empresas/api/v1` | empresa (`POST`, `PUT`, `GET`), establecimientos, puntos de emisión, certificado `.p12` (subir, ver, revocar), logo (subir, ver, borrar), configuración clave/valor (`ride.color`, …) |
| inventario | `/inventario/api/v1` | categorías, ítems (filtros `tipo`, `categoriaId`, `ruc`), imágenes, kárdex (entradas, ajustes, movimientos) |
| comprobantes | `/comprobantes/api/v1` | emitir factura, nota de crédito, nota de débito, guía de remisión, retención, liquidación de compra; listar (filtros `estado`, `empresaRuc`), detalle, XML, RIDE (PDF), ticket (texto/ESC-POS), reenviar correo; catálogos del SRI (`GET`, `PUT` admin) |
| sri-conector | `/sri/...` | envíos por comprobante o por clave de acceso, XML enviado, reabrir consulta |
| orquestador | `/sagas/api/v1` | estado de la saga de un comprobante, reintentar, reenviar notificaciones fallidas |
| notificacion | `/notificaciones/...` | notificaciones de un comprobante; plantillas de correo (listar, variables, por defecto, vista previa, guardar, borrar, historial) |

Roles: `ADMIN`, `OPERADOR`, `LECTURA`. Una api-key vale para **una** empresa, **un** rol y, opcionalmente, un
establecimiento y punto de emisión.

## 4. Huecos encontrados (backend) que bloquean o afectan una facturación real

| # | Hueco | Impacto | Propuesta |
|---|---|---|---|
| B1 ✔ resuelto, ver "Decisiones tomadas" | **No hay token para el navegador.** El login devuelve un token de *sesión* que solo sirve en identidad (y en `POST /empresas`). Los demás servicios solo aceptan api-keys, que duran 365 días y se muestran una sola vez. | **Bloqueante**: sin esto el frontend no puede llamar a comprobantes, inventario, etc. | Endpoint nuevo en identidad: `POST /usuarios/me/empresas/{ruc}/token` (con la sesión) → JWT corto (p. ej. 30 min) con los mismos claims de una api-key (`ruc`, `rol`, `establecimiento`, `puntoEmision`, `jti`). Los servicios lo verifican igual que una api-key. **No** recomiendo crear api-keys desde el navegador (quedan vivas 365 días y tienen límite de creación). **[DECIDIR]** |
| B2 | Permisos para el menú: el shell espera `permissions: [...]`; el backend tiene roles. | Menú | El shell traduce el rol a permisos (tabla de la sección 6). El backend sigue validando todo. |
| B3 ✔ resuelto, ver "Decisiones tomadas" | **CORS**: orígenes por defecto `localhost:3000,5173` (el shell va en `4200`); comprobantes solo permite `GET,POST,PUT` y hay `PATCH`/`DELETE` en otros servicios. | Bloqueante en local | Agregar `http://localhost:4200` a `CORS_ORIGINS` y revisar métodos y cabeceras (`traceparent`) por servicio. |
| B4 ✔ resuelto, ver "Decisiones tomadas" | Listados **sin paginación ni filtro por fechas/número/cliente** (`GET /comprobantes`, `GET /items`). | Con volumen real la pantalla se vuelve lenta | `page`, `size`, `desde`, `hasta`, `tipo`, `numero`, `identificacionComprador`. |
| B5 ✔ resuelto, ver "Decisiones tomadas" | `PUT /catalogos/{catalogo}` exige el encabezado `X-Catalogos-Admin-Token` (secreto compartido). | El navegador no debe tener ese secreto | Que acepte una api-key/token con rol `ADMIN`, o dejar catálogos fuera del frontend. **[DECIDIR]** |
| B6 | **No hay catálogo de clientes/compradores**: cada factura se escribe el comprador a mano. | Operación diaria lenta y con errores | Módulo de clientes (identificación, razón social, correos, dirección, teléfono). **[DECIDIR]** dónde vive (comprobantes-service o servicio nuevo). |
| B7 | **Anulación** fuera de alcance (`ANULADO` existe pero no hay flujo). | En la vida real se anulan comprobantes (en el portal del SRI) | Mínimo: registrar "anulado en el SRI" con fecha y motivo. **[DECIDIR]** |
| B8 | **Reportes**: no hay ventas por período, IVA por tarifa, retenciones emitidas ni exportación (Excel/ATS). | Contabilidad lo pide cada mes | Endpoint(s) de reportes. **[DECIDIR]** alcance (¿ATS?). |
| B9 | **Recuperar contraseña** ("olvidé mi contraseña") no existe. | Soporte | Token de un solo uso por correo. **[DECIDIR]** |
| B10 | Panel de inicio: no hay endpoint de resumen (emitidos hoy, rechazados, pendientes en el SRI). | Solo estético al inicio | Endpoint de resumen o calcularlo con el listado paginado. |
| B11 (parcial, ver "Decisiones tomadas") | OpenAPI de cada servicio: hay que confirmar que `/q/openapi` esté expuesto y completo (tipos, enums, códigos de error) para generar los clientes. | Factor XIII | Revisarlo en la fase 1; completar anotaciones donde falte. |

Fuera de alcance salvo que digas lo contrario: proformas/cotizaciones, cuentas por cobrar y cobros, compras/proveedores.

## 5. Arquitectura del frontend

- Carpeta nueva: `docker-kafka/facturacion-frontend/` (fuera de los servicios Java).
- Generado con `microfrontend-scaffold-mejorado`: shell y micros **Angular 22**, componentes standalone, cada componente en tres archivos `.ts/.html/.css`, micros con ShadowDom, versiones exactas y `package-lock.json` por app.
- Node del equipo: `v24.0.0`, que **no sirve para Angular 22** (pide ^22.22.3, ^24.15.0 o >=26). Primera tarea: instalar Node 24 LTS reciente con nvm (tarea 0.4).
- **Librería `@facturacion-frontend/comun`** (TypeScript sin framework, dependencia `file:../comun`; no es un micro). El skill ya trae errores de API, `traceparent` y permisos; el proyecto agrega:
  - cliente HTTP base e interceptores (token, 401, error del catálogo → `ErrorApi` con código y texto, `traceparent`);
  - clientes generados del OpenAPI de cada servicio;
  - dinero, fechas Ecuador, validadores de RUC/cédula/pasaporte;
  - componentes de UI (tabla paginada, campo de dinero, fecha, selector de catálogo, mensajes) y tokens de diseño.
- **Estructura de cada micro** (las dependencias solo apuntan hacia adentro, igual que la arquitectura hexagonal del backend):

  ```
  mfe-<nombre>/src/app/
    dominio/          modelos y reglas puras (vista previa de totales, validaciones); sin Angular
    aplicacion/       fachadas por caso de uso con signals (EmitirFacturaFachada) y puertos (InjectionToken)
    infraestructura/  adaptadores HTTP (sobre los clientes generados) y el puente con el shell
    presentacion/     páginas (contenedores) y componentes de presentación
  ```

- El shell es dueño de la sesión. Los micros piden el token con `getToken()`, a través de un puerto. Ante un 401 llaman `unauthorized()`.
- Formularios reactivos tipados; ningún `innerHTML` con datos del usuario.
- Errores: se muestra el texto del catálogo y el código (para soporte), nunca un stack.
- Nombres en el código: en español con verbo en infinitivo, como el backend (`emitirFactura`, `obtenerComprobantes`), salvo las convenciones de Angular (`ngOnInit`, `inject`, `signal`). Las plantillas del skill mejorado ya vienen así.

## 6. Módulos (micros) y pantallas

Regla de nombres: `micro-<modulo-funcion>` nombra el contexto de negocio y lo que hace, no una pantalla suelta. Un
micro agrupa las pantallas que cambian juntas; emitir y consultar comprobantes van separados porque tienen ritmos de
cambio, permisos y carga distintos (formularios complejos frente a listados y seguimiento).

| Carpeta / etiqueta | Ruta | Servicio(s) | Pantallas |
|---|---|---|---|
| **`shell-facturacion`** | `/` | identidad | Login, registro, selector de empresa / establecimiento / punto de emisión, menú por permisos, tema claro/oscuro con el color de la empresa, migas, "no tienes acceso", cierre de sesión al vencer el token |
| `micro-configuracion-empresa` | `/configuracion-empresa` | firma-electronica, identidad | Datos de la empresa (RUC, razón social, obligado a contabilidad, contribuyente especial, gran contribuyente, ambiente PRUEBAS/PRODUCCION), establecimientos, puntos de emisión, certificado `.p12` (subir con clave, vigencia, revocar), logo, color, asunto de correo, usuarios de la empresa y su rol |
| `micro-inventario` | `/inventario` | inventario | Categorías, ítems (producto/servicio, precio, IVA/ICE según catálogo), imágenes, kárdex (entradas, ajustes, movimientos, stock) |
| `micro-clientes` | `/clientes` | nuevo | ✔ Listado, nuevo, editar, activar o desactivar; *Nueva factura* busca al comprador entre los clientes guardados |
| `micro-emision-comprobantes` | `/emision-comprobantes` | comprobantes | Factura, nota de crédito, nota de débito, retención, guía de remisión y liquidación de compra (una estrategia por tipo) |
| `micro-consulta-comprobantes` | `/consulta-comprobantes` | comprobantes, sri-conector, orquestador, notificacion | Listado con filtros, detalle con línea de tiempo (estado, saga, envíos al SRI, correos), XML/RIDE, ticket, reenviar correo, reintentar, reabrir consulta al SRI |
| `micro-reportes` | `/reportes` | comprobantes, inventario | ✔ Una pantalla para los 12 reportes: elegir, filtrar (rango, agrupar, tipo, establecimiento), ver paginado y exportar |
| `micro-plantillas-correo` | `/plantillas-correo` | notificacion | Plantillas por tipo, variables, vista previa con logo, historial, restaurar la de por defecto |
| `micro-catalogos-sri` *(si se aprueba B5)* | `/catalogos-sri` | comprobantes | Ver y editar catálogos del SRI (tarifas IVA/ICE/IRBPNR, retenciones, formas de pago) |
| `micro-operaciones-sri` | `/operaciones-sri` | orquestador, sri-conector | Comprobantes atascados o rechazados, reenviar notificaciones fallidas |
| `micro-cuenta-usuario` | `/cuenta-usuario` | identidad | Perfil, cambiar contraseña, mis empresas (salir de una), api-keys para integraciones (crear, ver una sola vez, revocar) | **Hecho (2026-12-06):** listados paginados, crear api-key (valor visible una sola vez), revocar, salir de una empresa, perfil y cambio de contraseña; la escritura exige `cuenta-usuario:write`.
| `micro-administracion-accesos` | `/administracion-accesos` | identidad, firma-electronica | ✔ *Usuarios y permisos* (agregar usuarios a la empresa, rol, alcance por establecimiento y punto, excepciones CONCEDER/DENEGAR), *Roles y permisos* (consulta) y *Menú y pantallas* (administrar el menú de la base) |

Por qué hay 11 micros y no 7: la orden inicial de `init` (Fase 2) nombraba 7 (`configuracion-empresa`, `inventario`, `emision-comprobantes`, `consulta-comprobantes`, `plantillas-correo`, `operaciones-sri`, `cuenta-usuario`). Se sumaron: `administracion-accesos` (el menú, los roles y las excepciones salen de la base de datos y alguien con rol ADMIN tiene que administrarlos; no estaba en la tabla inicial), `clientes` (B6), `reportes` (B8) y `catalogos-sri` (B5), los tres últimos marcados desde el inicio como «si se aprueba». Estado al 2026-12-09: 9 construidos y 2 por construir (`catalogos-sri`, `operaciones-sri`). Cada uno es un contexto con permisos propios (`<modulo>:read/write`); si se prefiere menos, `clientes` puede ir dentro de `emision-comprobantes` y `catalogos-sri` dentro de `administracion-accesos`.

### Rol → permisos del menú (el backend vuelve a validar)

Va en `PERMISOS_POR_ROL` (configuración del shell), no en el código. Cada fila otorga también `<modulo>:access`.

| Permiso | LECTURA | OPERADOR | ADMIN |
|---|:-:|:-:|:-:|
| `consulta-comprobantes:read` | ✔ | ✔ | ✔ |
| `consulta-comprobantes:write` (reenviar correo, reintentar) | | ✔ | ✔ |
| `emision-comprobantes:*` | | ✔ | ✔ |
| `inventario:read` | ✔ | ✔ | ✔ |
| `inventario:write` | | ✔ | ✔ |
| `clientes:read` / `clientes:write` | ✔ / | ✔ / ✔ | ✔ / ✔ |
| `reportes:read` | ✔ | ✔ | ✔ |
| `configuracion-empresa:read` | ✔ | ✔ | ✔ |
| `configuracion-empresa:write` (certificado, logo, establecimientos, usuarios, color) | | | ✔ |
| `plantillas-correo:*`, `catalogos-sri:*`, `operaciones-sri:*` | | | ✔ |
| `cuenta-usuario:*` | ✔ | ✔ | ✔ |

## 7. Colores de la empresa

- **Decidido (2026-12-06):** dos claves por empresa en `configuracion_empresa`, `empresa.color1` (primario; también el color del número en el RIDE, rojo `#D92626` si falta) y `empresa.color2` (secundario, acento de la app), ambas `#RRGGBB`. Solo las edita el ADMIN de la empresa (`POST`/`PATCH /empresas/{id}/configuracion/{clave}`); el backend ya las valida. `ride.color` desapareció.
- En la base local **no hay ninguna empresa con color configurado** (la tabla de configuración está vacía; hay 1 empresa).
- El shell del skill necesita `--brand` y `--brand-soft`; el resto se deriva.
- Del color primario se calculan:
  - `--brand-soft`: mezcla con blanco ~12 % (fondos suaves);
  - `--brand-contrast`: blanco o negro según la luminancia (contraste AA);
  - el tono de hover y el del tema oscuro (más claro);
  - si el color es muy claro (amarillo, por ejemplo), se oscurece para textos y enlaces.
- Antes de elegir empresa (login) se usa una paleta neutra.
- `empresa.color2` es el acento (insignias, destacados); si no está, se deriva del primario.
- La app y el RIDE comparten `empresa.color1`.
- El shell aplica el color con `aplicarColorMarca` (ya en el skill) al elegir la empresa. En `micro-configuracion-empresa` va un selector de color con vista previa del contraste.

## 8. Orden de las tareas

**Fase 0 – Confirmaciones y base**
- 0.1 Respuestas a los **[DECIDIR]**.
- 0.2 Registrar las reglas del frontend en un `CLAUDE.md` del proyecto nuevo (capas, SOLID, nombres, pruebas, configuración, seguridad), igual que el backend.
- 0.3 ✔ Skill mejorado `microfrontend-scaffold-mejorado`:
  - Angular 22 y nombres `shell-*`/`micro-*`;
  - capas con reglas de ESLint, puertos y dobles en memoria;
  - interceptores (token, `traceparent`, errores) y librería `comun`;
  - Vitest con 80 % de cobertura, versiones exactas y auditoría;
  - color de marca en tiempo de ejecución y Faro;
  - Dockerfile nginx sin root con CSP y `config.json` desde variables de entorno.
- 0.4 Instalar Node 24 LTS reciente (≥ 24.15) con nvm y regenerar el proyecto de prueba del skill con Angular 22. Hoy quedó validado con Angular 21, porque el Node del equipo es 24.0.0.

**Fase 1 – Backend mínimo para el navegador** (con pruebas `testDeberia…`, catálogo de errores y ARQUITECTURA.md)
1. B1 token web corto por empresa.
2. B3 CORS para el shell (orígenes, métodos, `traceparent`).
3. B4 paginación y filtros en comprobantes e ítems.
4. B11 OpenAPI completo en los 7 servicios.
5. B5, B6, B7, B8, B9 según lo que se apruebe.

**Fase 2 – Esqueleto y calidad desde el día uno**
6. `node .claude/skills/microfrontend-scaffold-mejorado/scripts/mfe.mjs init facturacion-frontend --shell facturacion --micro configuracion-empresa --micro inventario --micro emision-comprobantes --micro consulta-comprobantes --micro plantillas-correo --micro operaciones-sri --micro cuenta-usuario` (+ `clientes`, `reportes`, `catalogos-sri` si se aprueban). Esto ya deja versiones exactas, ESLint, Vitest con cobertura, `es-EC`, Dockerfiles y la configuración por variables de entorno.
7. Playwright para las pruebas de punta a punta.
8. En `comun`: dinero (USD, 2 decimales), fechas en `America/Guayaquil`, validadores de RUC, cédula y pasaporte.
9. Componentes de UI compartidos (tabla paginada, campo de dinero, fecha, selector de catálogo): **[DECIDIR]** copiarlos en cada micro o publicarlos como paquete aparte. `comun` no tiene Angular.
10. Generación de tipos desde el OpenAPI (script reproducible) y prueba de contrato.
11. Mapear las variables de entorno de cada app en `facturacion-despliegue` (ConfigMap por ambiente).

**Fase 3 – Shell** (dividido por responsabilidades)
12. Configuración, almacenamiento del token, cliente de identidad y permisos por rol, cada uno en su propio servicio.
13. Login → `/usuarios/me` → `/usuarios/me/empresas` → elegir empresa (y establecimiento/punto si aplica) → token web.
14. Renovación del token y cierre de sesión.
15. Tema con el color de la empresa.
16. Registro de usuario y creación de la primera empresa (bootstrap con el token de sesión).
17. Pruebas unitarias de sesión, permisos y tema.

**Fase 4 – Micros, en el orden en que se necesitan para emitir** (cada uno con capas, puertos, dobles en memoria y pruebas)
18. `micro-configuracion-empresa` (sin certificado ni establecimiento no se puede firmar).
19. `micro-inventario`.
20. `micro-clientes` (si se aprueba).
21. `micro-emision-comprobantes`:
    - factura primero, como estrategia base;
    - luego nota de crédito, nota de débito, retención, guía de remisión y liquidación de compra como estrategias nuevas.
22. `micro-consulta-comprobantes`: listado, detalle y acciones.
23. `micro-plantillas-correo`, `micro-operaciones-sri`, `micro-catalogos-sri`, `micro-reportes`, `micro-cuenta-usuario`.

**Fase 5 – Calidad transversal**
24. Punta a punta: login → empresa → factura → AUTORIZADO → RIDE.
25. Accesibilidad (contraste AA con el color de la empresa), móvil y tableta.
26. Telemetría del navegador: habilitar `faro.receiver` en Alloy y `TELEMETRIA_URL` por ambiente (el shell ya trae Faro, sin datos personales).
27. Revisión de seguridad: CSP, cabeceras, dependencias (`npm audit`), ningún secreto en el bundle.

**Fase 6 – Despliegue**
28. Imágenes: el Dockerfile de cada app ya lo genera el skill (nginx sin root, 8080, `/salud`, CSP, caché, logs JSON); construirlas en CI con etiqueta de versión.
29. Manifiestos en `facturacion-despliegue` (overlays desarrollo/pruebas/produccion, ConfigMap con la configuración), Ingress y API en WSO2.
30. CI:
    - lint, pruebas, cobertura y build;
    - imagen y escaneo en Harbor (con el bloqueo de vulnerables);
    - etiqueta inmutable por versión.

## 9. Validaciones de facturación real que el frontend debe cubrir

- Identificación del comprador: RUC (13), cédula (10) con dígito verificador, pasaporte, consumidor final (`9999999999999`, con el tope de monto que fija el SRI).
- Totales: subtotal por tarifa de IVA, descuentos, ICE, IRBPNR, propina, total. El frontend muestra la vista previa; el backend calcula el valor oficial.
- Formas de pago desde el catálogo, con la suma igual al total.
- Nota de crédito y nota de débito: comprobante de sustento (número y fecha).
- Retención: documento sustento, códigos y porcentajes del catálogo.
- Guía de remisión: transportista, placa, fechas de traslado y destinatarios.
- Ambiente visible siempre (PRUEBAS / PRODUCCIÓN) para no emitir en el que no es.
- Alerta de certificado por vencer.
- Correos del comprador: máximo 3, separados por coma.

## 10. Otras decisiones

- **[DECIDIR]** En local, ¿el frontend llama directo a cada servicio o pasa por WSO2? Por WSO2, la clave de aplicación quedaría visible en el navegador.
- ✔ Cobertura mínima: 80 % en `dominio` y `aplicacion` (la exige `ng test`); la presentación se cubre con pruebas de componentes y de punta a punta.

## 11. Pendientes (estado al 2026-12-06)

### 11.1 Entorno

- **Node 24.15.0 portable** en `D:\inf_sri\PROYECTOS\PERSONALES\herramientas\node-v24.15.0-win-x64` (`nvm install` pide administrador): anteponerlo al `PATH` antes de `npm`. Con él, `comun`, `ui` y los 7 micros pasan lint, pruebas y build con Angular 22.
- El generador (`add`) debería fijar las versiones de Angular del proyecto en lugar de tomar la última.
- Generar los proyectos **fuera de `%TEMP%`**: ahí Windows bloquea el `esbuild.exe` (`spawnSync … EPERM`).

### 11.2 Skill `microfrontend-scaffold-mejorado`

Probado con Angular 21 (shell `facturacion` + micro `inventario`):

| Verificación | Estado |
|---|---|
| Generación (`init`), `ng lint`, `ng test` con cobertura (≥ 93 %), `ng build` sin avisos | ✔ |
| `npm start`: shell 4200, micro 4201 y API de ejemplo 4000 responden; login, perfil, 401 sin token, 400 con código, CORS con `traceparent` (con curl) | ✔ |
| Generación y build con **Angular 22** | Pendiente (Node, 11.1) |
| El micro dentro del shell en un navegador (menú por permisos, migas, tema, color de marca, cierre de sesión al vencer) | Pendiente |
| `docker build` del shell y del micro; arrancar la imagen con variables de entorno y revisar la CSP en el navegador | Pendiente |
| Comando `add` sobre un proyecto existente | Pendiente |
| Envío real a Faro (`faro.receiver` en Alloy) | Pendiente |

### 11.3 Decisiones abiertas

| # | Decisión | Sección |
|---|---|---|
| D1 | ✔ Resuelta: token web por empresa con alcance de un establecimiento y un punto de emisión (la pantalla de asociación está en *Usuarios*, micro administracion-accesos) | 4 (B1) |
| D2 | ✔ Resuelta: solo el super admin de la plataforma edita catálogos (falta la pantalla `micro-catalogos-sri`, con el token de plataforma) | 4 (B5) |
| D3 | ✔ Aprobado y construido en el backend: clientes (B6), anulación (B7), reportes (B8), recuperar contraseña (B9) y resumen del inicio (B10); probados contra Postgres | 4 (B6–B10) |
| D4 | ✔ Resuelta: `empresa.color1` y `empresa.color2` (ver sección 7) | 7 |
| D5 | ✔ Resuelta (2026-12-07): en local el navegador llama a cada servicio directo (una URL por servicio en `config.json`, CORS); en pruebas y producción, al gateway del mismo origen, donde WSO2 valida el JWT. Las URLs salen de variables de entorno (`API_*_URL`) al arrancar el contenedor | 10 |
| D6 | ✔ Resuelta (2026-12-07): `ui` se empaqueta dentro de cada micro al compilar (copia con `npm run sincronizar-ui`); Native Federation solo comparte `@angular/*` y `rxjs`. Así cada micro se despliega solo, sin acoplar versiones de `ui` en tiempo de ejecución | 8 (tarea 9) |

### 11.4 Backend antes de construir

- ✔ Hechos y probados contra Postgres: B1 (token web), B3 (CORS), B4 (listados), B6 (clientes), B7 (anulación), B8 (reportes), B9 (recuperar contraseña), B10 (resumen), D2 (super admin con escritura de catálogos) y D4 (colores). Falta una llamada CORS real desde el navegador.
- B11 hecho: esquema de error, GET tipados y esquema de la respuesta de cada escritura en los 7 servicios.
- Nuevos endpoints para las pantallas: `/clientes`, `POST /comprobantes/{id}/anulacion`, `/reportes/{ventas,impuestos,retenciones,resumen}`, `POST /usuarios/recuperar-password` y `/restablecer-password` (ver GUIA_PRUEBAS_MANUALES.md, secciones 12 a 15).

### 11.5 Paginación y exportación (regla del proyecto, decidida el 2026-12-06)

- **Todo endpoint que lista o exporta va paginado** (`page` desde 0, `limit` hasta 200) y responde `{items, page, limit, total, totalPages}`; el total va siempre en el cuerpo, nunca en cabeceras. Hecho en los 7 servicios: comprobantes, clientes, catálogos, reportes, ítems, categorías, kárdex, imágenes, valoración y movimientos de inventario, empresas, establecimientos, puntos de emisión, configuración, plantillas e historial, api-keys, miembros, "mis empresas" y sagas. Excepciones: objetos únicos (resumen del inicio) y listas fijas de metadatos (nombres de catálogos, variables de plantilla).
- **No hay CSV en el servidor.** Exportar es del frontend: pide las páginas una tras otra (con límite 200) y arma el archivo (CSV/Excel). Lo hace el mismo componente común, no cada pantalla.
- **Componente común de paginación (`@facturacion-frontend/ui`)**: una tabla/lista paginada reutilizable que recibe una función `(page, limit, sort, filtros) => Observable<Pagina<T>>`, muestra el paginador, el selector de tamaño, el orden y los estados de carga y vacío, y ofrece la acción "Exportar" (recorre las páginas con barra de avance y cancelación). Todos los micros listan con él; ninguna pantalla implementa su propia paginación. El tipo `Pagina<T>` (`items, page, limit, total, totalPages`) vive en la librería compartida.

Estructura del frontend (decidida el 2026-12-06): una carpeta por componente o funcionalidad en cada capa (`presentacion/<componente>/`, `dominio/<concepto>/`, ...), estilos generales en una sola hoja por app (ningún componente lleva `.css`) y la librería `ui/` como única fuente de los componentes comunes, que cada app recibe copiada con `npm run sincronizar-ui`. Las reglas completas están en `facturacion-frontend/CLAUDE.md`.

### 11.6 Reportes disponibles para las pantallas (`micro-reportes`)

Comprobantes: `ventas`, `ventas-netas`, `ventas-por-cliente`, `ventas-por-item`, `ventas-por-forma-pago`, `ventas-por-establecimiento`, `impuestos`, `retenciones`, `observados` y `resumen` (inicio). Inventario: `valoracion`, `movimientos` y `salidas`. Rango máximo de 366 días; ver GUIA_PRUEBAS_MANUALES.md, sección 14.


## Hecho (2026-12-06, noche)
- **`micro-administracion-accesos`** (`/administracion-accesos`): *Usuarios y permisos* (un ADMIN elige su empresa, agrega usuarios, cambia su rol, quita su acceso y gestiona sus excepciones CONCEDER/DENEGAR) y *Roles y permisos* (consulta de qué da cada rol; cambiarlo solo lo permite la API a un super administrador). Todo paginado y exportable. Menú y permisos en la migración V13 de identidad.
- **Componentes comunes nuevos en `ui`:** `<ui-acciones-fila>` (acciones por fila como icono con tooltip; hasta 2 a la vista y, con más, todas agrupadas en un solo botón de tres puntos con submenú), `<ui-icono>` (catálogo de iconos; el nombre puede venir de la base), y `<ui-confirmacion>` + `ServicioConfirmacion` (diálogo nativo `<dialog>` que reemplaza a `confirm()`).
- Pendiente: que el shell lea `GET /usuarios/me/menu` (con los iconos de la base) en lugar de `mfes.json`/`menu.json`; CRUD de módulos y opciones de menú; avisos tipo toast.

## Hecho (2026-12-08)
- **`micro-plantillas-correo`** (4204): pantallas reales de plantillas e historial.
- **`micro-inventario`** (4205, `/inventario`): *Ítems y kárdex* (alta y edición con tarifa de IVA y categoría; kárdex de cada producto con entradas, ajustes y filtro por fechas) y *Categorías*. Menú en la migración V20 de identidad.
- **`micro-emision-comprobantes`** (4206, `/emision-comprobantes`): *Nueva factura*. Cálculo exacto como el backend (`ConstructorDetalles`: BigInt, ICE porcentual o por unidad, IVA sobre base + ICE, IRBPNR fuera de la base, HALF_UP a centavos), validación de identificación igual que la API, pagos que deben cuadrar al centavo, campos adicionales, aviso extra en ambiente PRODUCCIÓN y `Idempotency-Key` (se conserva ante fallas de red, 408, 409 y 429; `Idempotency-Replayed` avisa de un envío repetido). Al emitir lleva al detalle en la consulta (`mfe:navigate` a otro micro). Menú en V21.
- **`micro-consulta-comprobantes`** (4207, `/consulta-comprobantes`): listado con filtros en la API (texto, tipo, estado, fechas), descarga de RIDE y XML, y detalle con líneas, línea de tiempo de la saga, el envío al SRI y el correo, y acciones de recuperación: reenviar el correo (envía un correo real), reintentar la saga, reabrir la consulta de autorización (`ERROR_CONSULTA`) y registrar la anulación (solo ADMIN). Menú en V21.
- `comun`: `armarPaginaEnMemoria` (las líneas de un comprobante usan la misma tabla paginada); fecha y hora en 24 h (`hourCycle: 'h23'`). `ui`: `<ui-area-texto>` (`txa-`), `tipo="date"` en `<ui-campo-texto>` y `descargarArchivo` con contenido binario. Plantillas del skill y de `tools/` actualizadas.
- Presupuesto de estilos de componente en 8 kB (aviso) / 16 kB (error) en todas las apps y en el generador: con Shadow DOM la raíz lleva la hoja general completa.
- `comprobantes-service` expone por CORS `Idempotency-Key` (petición) y `Idempotency-Replayed` y `Content-Disposition` (respuesta).
- La empresa guarda `agenteRetencion` y `regimenRimpe` (firma-electronica V13, `POST`/`PUT`/`GET /empresas`): *Datos de la empresa* los edita y *Nueva factura* muestra sus leyendas y los envía al emitir.
- Sin probar en el navegador con los servicios reales: inventario, emisión y consulta (lint, pruebas y build en verde).

## Hecho (2026-12-08, noche)
- **`micro-clientes`** (4208, `/clientes`): *Clientes* — listado con filtros (texto, tipo de identificación, estado), alta, edición (la identificación no cambia) y activar o desactivar con confirmación. Escribir pide `clientes:write`. Menú en la migración V22 de identidad.
- `comun`: la validación de la identificación (tabla 6 del SRI) pasa de emisión a `comun` (`validarIdentificacion`, `TIPO_*`); la usan emisión y clientes.
- Colección Postman `documentacion/postman/Accesos_Menu_Permisos.postman_collection.json`: token web con `perms`, menú, roles, CRUD de módulos y opciones, y una excepción DENEGAR que da 403 `GEN-403-007`.

## Hecho (2026-12-09)
- **`micro-administracion-accesos`, *Usuarios*:** «Cambiar rol y alcance» elige el establecimiento y el punto de emisión del usuario (listas de la empresa activa, firma-electronica-service; sin elegir = todos) y la tabla muestra el alcance. Antes «Cambiar rol» enviaba solo `rol` y la API, que reemplaza rol y alcance juntos, borraba la restricción del usuario sin avisar. El micro tiene una URL nueva en `config.json`: `apiEmpresasUrl` (variable `API_EMPRESAS_URL` en el contenedor). Falta dar el alcance al agregar al usuario (la API lo acepta).
- **`micro-reportes`** (4209, `/reportes`): una sola pantalla para los 12 reportes. Cada reporte es una definición en `dominio/catalogo-reportes` (ruta, columnas y qué filtros usa): agregar uno no cambia la pantalla. Las filas salen de la API paginadas y la tabla común las exporta. Los reportes de ventas, impuestos y retenciones van a comprobantes (`apiUrl`) y los de inventario a `apiInventarioUrl`. Menú en la migración V24 de identidad. Falta que la valoración muestre el valor total del inventario (la API lo trae junto a la página).
- **Vocabulario:** quien tiene una cuenta es un *usuario* (no una «persona»): pantallas (*Usuarios y permisos*, ruta `usuarios`), mensajes de la API, OpenAPI y comentarios. «Persona» queda para la persona natural o jurídica del SRI. Los textos de tablas y roles que ya vivían en la base se actualizaron con la migración V23 de identidad (las anteriores no se editan).
- **Formularios en rejilla:** `.formulario-rejilla` (en `ui`) usa filas de dos columnas iguales (6 y 6); en pantallas angostas, una. Lo que ocupa la fila entera lleva `.acciones` o `.ancho-completo`. Los micros dejaron de redefinirla. Los 18 formularios de varios campos de todos los micros (accesos, empresa, consulta, cuenta, inventario, plantillas, clientes, reportes) ya la usan; el del logo, de un solo campo, no.
- **Catálogos en combos (2026-12-09):** lo que es catálogo vive en la base y las pantallas lo piden a la API, no lo escriben a mano. `ListaCatalogo` (`ui`) carga un catálogo de `GET /catalogos/{catalogo}` (solo activos) y da las opciones del combo y el nombre de cada valor; cada micro aporta su puerto y su adaptador HTTP. Hoy: `tipo_comprobante` (consulta, plantillas y reportes; plantillas usa `apiCatalogosUrl` porque el catálogo es de comprobantes-service) y `tipo_identificacion` (clientes, sin consumidor final; emisión ya lo leía). Las descripciones se escriben con inicial en mayúscula y tildes (migración `V29`), para que ningún combo mezcle «CEDULA» con «Factura». Reportes abre en Factura y ya no tiene opción vacía. Siguen escritos a mano porque no hay tabla que los respalde: rol (`ADMIN`, `OPERADOR`, `LECTURA`; la tabla `identidad.rol` existe pero no tiene nombre para mostrar), ambiente, estados del comprobante, tipo de establecimiento, tipo de ítem y de categoría, tipo de movimiento del kardex y régimen RIMPE.
