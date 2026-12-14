# Frontend de facturación electrónica

Shell Angular 22 que carga micros (Web Components) con Native Federation. Código en `facturacion-frontend/`; las reglas de
desarrollo están en `facturacion-frontend/CLAUDE.md` y el generador en `.claude/skills/microfrontend-scaffold-mejorado`.
Este documento describe lo que existe, cómo se conecta con el backend y lo que falta.

## 1. Componentes del repositorio

| Carpeta | Qué es |
|---|---|
| `shell-facturacion/` (4200) | Sesión, menú, empresa activa, tema, migas, carga de los micros y entrega de credenciales |
| `micro-<modulo>/` (4201–4210) | Un micro por contexto de negocio, desplegable por separado |
| `comun/` | TypeScript sin framework: errores de API, `traceparent`, permisos, paginación, formato Ecuador (USD, fechas), validación de identificación, catálogos |
| `ui/` | Componentes Angular comunes; cada app recibe una copia en `src/app/compartido/ui` (`npm run sincronizar-ui`, que no se versiona) |
| `tools/` | `mfe.mjs` (agregar micro, ejecutar scripts en todas las apps) y `dev.mjs` (levanta todo) |

Versiones exactas (`.npmrc` con `save-exact=true`), `package-lock.json` versionado, Node `^24.15.0`.
Comandos: `npm run install:all`, `npm start`, `npm run lint`, `npm test` (cobertura mínima 80 % en `dominio` y `aplicacion`),
`npm run build`, `npm run auditar`, `node tools/mfe.mjs add <modulo>`.

## 2. Micros

| Micro (puerto, ruta) | Pantallas | Servicios que usa (clave de `config.json`) | Permisos |
|---|---|---|---|
| `cuenta-usuario` (4201, `/cuenta-usuario`) | Mis empresas (con razón social; salir de una), API-keys (crear, valor visible una vez, revocar), Mi perfil (datos y contraseña) | identidad (`apiUrl`) | `cuenta-usuario:read/write` |
| `administracion-accesos` (4202, `/administracion-accesos`) | Usuarios y permisos (agregar, rol, alcance por establecimiento y punto, excepciones CONCEDER/DENEGAR) | identidad (`apiUrl`), firma-electronica (`apiEmpresasUrl`) | `administracion-accesos:read/write` |
| `configuracion-empresa` (4203, `/configuracion-empresa`) | Datos de la empresa (incluye agente de retención y régimen RIMPE), Establecimientos y puntos de emisión, Certificado `.p12` y logo, color de la empresa | firma-electronica (`apiUrl`) | `configuracion-empresa:read/write` |
| `plantillas-correo` (4204, `/plantillas-correo`) | Plantillas por tipo de comprobante (más la genérica), variables, vista previa, historial, restaurar la de por defecto | notificacion (`apiUrl`), comprobantes (`apiCatalogosUrl`) | `plantillas-correo:*` |
| `inventario` (4205, `/inventario`) | Ítems y kárdex (alta, edición, entradas, ajustes, filtro por fechas), Categorías | inventario (`apiUrl`), comprobantes (`apiCatalogosUrl`) | `inventario:read/write` |
| `emision-comprobantes` (4206, `/emision-comprobantes`) | Nueva factura: comprador buscado entre los clientes, líneas con cálculo idéntico al backend, pagos que cuadran al centavo, campos adicionales, leyendas de agente de retención y RIMPE, `Idempotency-Key` | comprobantes (`apiUrl`), firma-electronica (`apiEmpresasUrl`), inventario (`apiInventarioUrl`) | `emision-comprobantes:write` |
| `consulta-comprobantes` (4207, `/consulta-comprobantes`) | Listado con filtros en la API, detalle con línea de tiempo (saga, envío al SRI, correo), descarga de RIDE y XML, reenviar correo, reintentar la saga, reabrir la consulta al SRI, registrar la anulación (ADMIN) | comprobantes (`apiUrl`), orquestador (`apiSagasUrl`), sri-conector (`apiSriUrl`), notificacion (`apiNotificacionesUrl`) | `consulta-comprobantes:read/write` |
| `clientes` (4208, `/clientes`) | Listado con filtros, alta, edición (la identificación no cambia), activar o desactivar | comprobantes (`apiUrl`) | `clientes:read/write` |
| `reportes` (4209, `/reportes`) | Una pantalla para los 12 reportes; cada reporte es una definición en `dominio/catalogo-reportes` (ruta, columnas, filtros) | comprobantes (`apiUrl`), inventario (`apiInventarioUrl`) | `reportes:read` |
| `super-administracion` (4210, `/super-administracion`) | Solo para el super administrador de la plataforma: Catálogos del SRI (elegir un catálogo, ver sus filas, registrar, cambiar y dar de baja o reactivar; el formulario sale de `GET /catalogos/{catalogo}/columnas`), Roles y permisos (qué permisos da cada rol) y Menú y pantallas (CRUD de módulos y opciones, con icono) | identidad (`apiUrl`), comprobantes (`apiCatalogosUrl`) | `super-administracion:read/write` |

Reportes: comprobantes (`ventas`, `ventas-netas`, `ventas-por-cliente`, `ventas-por-item`, `ventas-por-forma-pago`, `ventas-por-establecimiento`, `impuestos`, `retenciones`, `observados`) e inventario (`valoracion`, `movimientos`, `salidas`). Rango máximo de 366 días.

## 3. Shell

- **Sesión.** `POST /usuarios/login` devuelve el token de sesión, que vive solo en el shell. El perfil sale de `GET /usuarios/me` y las empresas (con rol y razón social) de `GET /usuarios/me/empresas`.
- **Empresa activa.** Selector `<ui-selector>` en la barra superior («razón social (RUC)»), con los mismos estilos de los selectores de los micros. Al cambiarla el shell recalcula el menú y los permisos con el rol del usuario en esa empresa y vuelve a montar el micro abierto.
- **Token de empresa.** `POST /usuarios/me/empresas/{ruc}/token` devuelve un JWT de 30 minutos con `ruc`, `rol`, `establecimiento`, `puntoEmision` y `perms`. El shell lo guarda en memoria, lo renueva antes de vencer y comparte una sola petición entre llamadas simultáneas de la misma empresa; la petición en curso de otra empresa nunca se reutiliza, y si la empresa activa cambia mientras se pide, se entrega el token de la actual.
- **Menú.** `GET /usuarios/me/menu?ruc=` entrega módulos y opciones (con icono) según los permisos efectivos; `menu.json` solo se usa si no hay `rutaMenu`.
- **Contrato con los micros** (eventos del navegador `mfe:*`): `mfe:company-request` (credencial de la empresa activa), `mfe:permissions-request`, `mfe:navigate`, `mfe:breadcrumb`, `mfe:unauthorized` (cierra la sesión) y `mfe:error` (telemetría). Detalle en `.claude/skills/microfrontend-scaffold-mejorado/references/contrato.md`.
- **Configuración del shell** (`public/config.json`): `apiUrl` (identidad), `rutaLogin`, `rutaPerfil`, `rutaMenu`, `rutaTokenEmpresa`, `pantallaInicial`, `camposLogin`, `permisosPorRol`, `colorMarca`, `telemetria`. Los micros disponibles están en `public/mfes.json` (etiqueta, permiso, URL del menú y del `remoteEntry.json`).
- **Color de la empresa.** `empresa.color1` (primario, también el del número del RIDE) y `empresa.color2` (acento), `#RRGGBB`, editables solo por ADMIN. El shell deriva `--brand-soft`, `--brand-contrast` y el tono del tema oscuro; sin empresa se usa una paleta neutra.

## 4. Permisos por rol

`permisosPorRol` (configuración del shell) se usa solo cuando la API no envía permisos; el menú y el token web traen los efectivos (rol más excepciones). Cada permiso `<modulo>:*` incluye `<modulo>:access`.

| Permiso | LECTURA | OPERADOR | ADMIN |
|---|:-:|:-:|:-:|
| `consulta-comprobantes:read` | ✔ | ✔ | ✔ |
| `consulta-comprobantes:write` | | ✔ | ✔ |
| `emision-comprobantes:*` | | ✔ | ✔ |
| `inventario:read` / `inventario:write` | ✔ / | ✔ / ✔ | ✔ / ✔ |
| `clientes:read` / `clientes:write` | ✔ / | ✔ / ✔ | ✔ / ✔ |
| `reportes:read` | ✔ | ✔ | ✔ |
| `configuracion-empresa:read` / `:write` | ✔ / | ✔ / | ✔ / ✔ |
| `plantillas-correo:*`, `administracion-accesos:*` | | | ✔ |
| `cuenta-usuario:*` | ✔ | ✔ | ✔ |

`super-administracion:*` no es de ningún rol de empresa: lo da el rol de sistema `SUPER_ADMIN`, que identidad suma al menú de las cuentas cuyo correo está en `SUPER_ADMIN_EMAILS`. Las llamadas que cambian catálogos del SRI llevan además el token de plataforma (`POST /usuarios/me/token-plataforma`, sin ruc ni rol; el micro lo pide con su token de sesión y lo renueva antes de vencer). Leer los catálogos usa el token de la empresa activa, así que la pantalla pide tener una empresa elegida.

El backend vuelve a validar siempre: los servicios exigen `<modulo>:write` al escribir con un token web (403 `GEN-403-007`) y el rol para las operaciones de gestión. Una api-key no lleva `perms` y se rige por su rol.

## 5. Arquitectura de cada app

```
src/app/
  dominio/<concepto>/        modelos y reglas puras, sin Angular (con su .spec.ts)
  aplicacion/<caso-de-uso>/  fachadas con signals; puertos como InjectionToken (puertos.ts) y dobles en memoria (dobles-en-memoria.ts)
  infraestructura/<adaptador>/  adaptadores HTTP, puente con el shell, interceptores (token, 401, error del catálogo, traceparent)
  presentacion/<componente>/ un componente = .ts + .html; sin .css (estilos generales en src/estilos/general.css)
  app.config.ts              único lugar donde un puerto se une a su adaptador
```

ESLint hace cumplir las capas. Cada puerto tiene un adaptador HTTP y un doble en memoria con el mismo contrato. Todo error visible pasa por `obtenerMensajeDeError` (texto del catálogo y código).

## 6. Librerías compartidas

- **`comun`:** `ErrorApi`/`obtenerMensajeDeError`, `traceparent`, permisos, `Pagina<T>` y `recorrerPaginas`/`armarPaginaEnMemoria`, dinero USD y fechas en `America/Guayaquil`, `validarIdentificacion` (RUC, cédula con dígito verificador, pasaporte, consumidor final), fortaleza de contraseña, `convertirAElementosCatalogo`/`obtenerTextoCatalogo`.
- **`ui`:** `ui-boton`, `ui-campo-texto`, `ui-area-texto`, `ui-campo-archivo`, `ui-campo-contrasena`, `ui-selector`, `ui-tabla-paginada` con `FachadaListadoPaginado`, `ui-acciones-fila`, `ui-icono`, `ui-confirmacion` + `ServicioConfirmacion`, `descargarArchivo`, `ListaCatalogo`. Todo control lleva `id` y `aria-label` (prefijos `btn-`, `txt-`, `sel-`, …). Los formularios de varios campos usan `.formulario-rejilla` (dos columnas iguales; una en pantallas angostas).

## 7. Listados y exportación

Todo endpoint que lista o exporta es paginado (`page` desde 0, `limit` hasta 200, `sort`, filtros) y responde `{items, page, limit, total, totalPages}`; el total va en el cuerpo. No hay CSV en el servidor: `ui-tabla-paginada` recorre las páginas de 200 en 200 y arma el archivo. Ninguna pantalla pagina, ordena ni exporta por su cuenta.

## 8. Catálogos y combos

Un combo muestra un nombre legible en `texto` y el código del servicio en `valor`. Lo que es catálogo vive en la base y se carga con `ListaCatalogo` desde `GET /catalogos/{catalogo}` (solo activos):

| Catálogo | Tabla (comprobantes-service) | Lo usan |
|---|---|---|
| Tipo de comprobante | `tipo_comprobante` | consulta, plantillas, reportes |
| Tipo de identificación | `tipo_identificacion` | clientes, emisión |
| Formas de pago, tarifas e impuestos | `forma_pago`, `tarifa_impuesto`, `impuesto` | emisión, inventario |

Siguen escritos en el código porque no tienen tabla: rol (`ADMIN`, `OPERADOR`, `LECTURA`; `identidad.rol` no tiene nombre para mostrar), ambiente, estados del comprobante, tipo de establecimiento, tipo de ítem y de categoría, tipo de movimiento del kárdex y régimen RIMPE.

## 9. Configuración y despliegue

- `public/config.json` en desarrollo; en el contenedor se genera al arrancar desde variables de entorno (`despliegue/config.json.template`, valores por defecto en `despliegue/05-valores-por-defecto.envsh`). Una imagen sirve para todos los ambientes.
- Variables por micro: `API_URL`, `API_EMPRESAS_URL`, `API_INVENTARIO_URL`, `API_CATALOGOS_URL`, `API_SAGAS_URL`, `API_SRI_URL`, `API_NOTIFICACIONES_URL` (según la tabla de la sección 2).
- Puertos de los servicios en desarrollo: firma-electronica 8091, inventario 8092, comprobantes 8093, sri-conector 8094, notificacion 8095, orquestador 8096, identidad 8097.
- Desarrollo: el navegador llama directo a cada servicio (CORS con `http://localhost:4200`; `CORS_ORIGINS` solo admite 4200, 3000 y 5173, así que un micro abierto solo en su puerto da 403). Pruebas y producción: gateway del mismo origen, donde WSO2 valida el JWT.
- Imagen: nginx sin root en 8080, `/salud`, CSP y cabeceras de seguridad, logs JSON por stdout con `traceparent`.
- Telemetría: Grafana Faro (errores y Web Vitals, sin datos personales) hacia Alloy.
- `npm start` no recompila `comun`: tras cambiar `comun/src` se corre `npm run build` en `comun`.
- Tras `npm run build` en una app con su servidor de desarrollo levantado, se borra `node_modules/.cache/native-federation` de esa app y se reinicia: el build deja ahí las librerías compartidas compiladas para producción y el navegador falla con `ngDevMode is not defined` («No se pudo iniciar la aplicación»).

## 10. Estado

**Implementado, con lint, pruebas y build en verde:** shell y los 10 micros de la sección 2, `comun`, `ui`.

**Probado en un navegador con datos reales:** shell con `cuenta-usuario`, `administracion-accesos` y `configuracion-empresa` (carga por Native Federation, Angular compartido una sola vez, token de la empresa activa). Los demás micros, incluido `super-administracion`, solo con lint, pruebas y build; los servidores de desarrollo (4200–4210) responden.

**Sin probar en el navegador:**
- Guardar datos de la empresa, subir `.p12` y logo, revocar el certificado, crear o editar un punto de emisión, el color del RIDE y las pantallas con rol LECTURA u OPERADOR.
- Usuarios: alcance al cambiar el rol, cambio de empresa en la barra superior y el caso sin empresa activa.
- Inventario, emisión, consulta (incluido «Reenviar correo», que envía un correo real; «Registrar anulación» exige ADMIN), clientes (con `clientes:write` y con solo lectura) y reportes (rango de 366 días, sin datos, valoración).
- Los combos de catálogo contra la API real y los formularios en dos columnas (también en pantalla angosta).
- Native Federation en producción (imagen nginx, CSP frente al import map, `NG_BUILD_OPTIMIZE_CHUNKS=0`), renovación del token de empresa en una sesión larga, `dev:solo`, menú vacío, avisos tipo toast, `init` completo del generador.
- Con servicios levantados: un usuario con DENEGAR `inventario:write` debe recibir 403 `GEN-403-007` al crear un ítem y la emisión por api-key no debe cambiar.

**No existe:**
- En `consulta-comprobantes`: filtro de comprobantes atascados o rechazados y acción masiva de reenvío de notificaciones fallidas (la API existe: `GET /sagas`, `POST /sagas/reenviar-notificaciones`). No hay micro aparte de operaciones.
- Valor total del inventario en el reporte de valoración (la API lo devuelve junto a la página).
- Alcance (establecimiento y punto) al agregar un usuario; hoy solo se fija al cambiar su rol (la API del alta ya lo acepta).
- Nombre para mostrar de los roles en el selector de empresa y en las pantallas.
- Pruebas de punta a punta (Playwright), clientes generados del OpenAPI y prueba de contrato.
- Otros comprobantes en emisión: nota de crédito, nota de débito, retención, guía de remisión y liquidación de compra (el backend los emite; la pantalla solo tiene factura).

## 11. Decisiones abiertas

- **Quién es super administrador.** `SUPER_ADMIN_EMAILS` (variable de identidad, en `env/<ambiente>.secretos.env`) lista los correos; vacía, nadie ve el módulo `super-administracion` ni obtiene el token de plataforma.
- **Leer catálogos sin empresa.** Los `GET /catalogos/...` piden api-key o token web, así que la pantalla de catálogos exige una empresa activa aunque el cambio use el token de plataforma. Alternativa: aceptar también el token de plataforma en las lecturas.
- **Sustento tributario.** Las descripciones de los códigos 11 a 15 se contrastan con la tabla 5 del ATS oficial.
- **Nombre de los roles.** `identidad.rol` no tiene columna con el nombre para mostrar; la pantalla de roles muestra el código.
- **Registro de empresa.** `POST /empresas` solo valida el formato del RUC (13 dígitos); el primer usuario en registrarlo queda como su ADMIN. No hay verificación contra el SRI ni dígito verificador en el backend.
