# Contrato micro ↔ shell

Es la frontera pública entre apps que se despliegan por separado. Sus nombres de campos y de eventos no se traducen ni
se cambian sin versionar el contrato: un micro publicado antes debe seguir funcionando.

## Qué publica cada micro

Un remote de **Native Federation** (`remoteEntry.json`) que expone `./bootstrap`. Al cargarse, ese módulo registra el custom element
`micro-<modulo>` con `@angular/elements` (`createApplication` + `createCustomElement`, raíz con ShadowDom). Angular y rxjs se
comparten con el shell como una sola copia (singleton): el micro no las vuelve a descargar. Junto a él publica:

| Archivo | Para qué |
|---|---|
| `remoteEntry.json` (+ chunks con hash) | descripción de lo que expone y comparte, y el código del micro |
| `menu.json` | pantallas del micro para el menú del shell |
| `config.json` | su configuración (`apiUrl`); se resuelve contra la URL del propio micro (`import.meta.url`) |

El atributo `path` del elemento contiene la pantalla actual (`input()` en la raíz) y cambia sin volver a montar el micro.

## mfes.json (en el shell)

```json
{
  "emision-comprobantes": {
    "label": "Emision Comprobantes",
    "tag": "micro-emision-comprobantes",
    "permission": "emision-comprobantes:access",
    "menu": "http://localhost:4201/menu.json",
    "remoteEntry": "http://localhost:4201/remoteEntry.json"
  }
}
```

`remoteEntry` es el campo vigente. `script` (un bundle suelto que registra su etiqueta, sin compartir Angular) se acepta solo para micros que no usen federación; si están los dos, manda `remoteEntry`.

La clave es el módulo y también la ruta del shell: `/emision-comprobantes/<pantalla>`. `style` es opcional (los micros
Angular no lo usan). En el contenedor, `mfes.json` se genera desde `mfes.json.template` con las variables
`URL_MICRO_<MODULO>`.

## Eventos (todos en `window`, prefijo `mfe:`)

| Evento | Quién lo emite | `detail` | Para qué |
|---|---|---|---|
| `mfe:token-request` | micro | `{ respond(token) }` | pedir el token (solo el shell lo guarda) |
| `mfe:permissions-request` | micro | `{ respond(permisos) }` | pedir los permisos para ocultar acciones |
| `mfe:navigate` | micro | `{ mfe, path }` | ir a `/<mfe>/<path>` |
| `mfe:company-request` | micro | `{ respond(credencial) }` | el micro pide la empresa activa y un token para operarla: `respond({ ruc, token })` o `respond(null)` si no hay empresa. El shell lo pide a la API, lo guarda solo en memoria y lo renueva antes de que venza |
| `mfe:unauthorized` | micro | — | la API respondió 401: el shell cierra la sesión |
| `mfe:profile-updated` | micro | `{ nombre }` | el usuario cambió su nombre: el shell actualiza el de la barra superior (se recorta a 80 caracteres y se descarta si no es texto) |
| `mfe:breadcrumb` | micro | `{ mfe, items: [{ label, href? }] }` | añadir niveles a las migas (`[]` para volver) |
| `mfe:breadcrumb-root` | shell | `{ mfe }` | el usuario pulsó la miga del micro |
| `mfe:error` | micro | `{ mfe, mensaje }` | error no controlado hacia la telemetría (sin datos personales) |
| `mfe:theme` | shell | `'light' \| 'dark'` | cambió el tema |

El shell responde a los `*-request` en el mismo ciclo; si nadie responde (micro corriendo solo), el micro recibe `null`
y sigue funcionando. En el micro todo esto está envuelto en `infraestructura/puente-shell/puente-shell.ts`, detrás del puerto `Shell`.

Reglas que aplica el shell: nombres y rutas validados con expresiones regulares; migas con un máximo de 5 niveles y 60
caracteres, siempre como texto (nunca HTML), y `href` solo interno (`#/…` o `/…`); se ignoran eventos de un micro que
no está abierto.

## Login, permisos y menú

**API que necesita el shell** (rutas y nombres de campos en `config.json`):

| Endpoint | Recibe | Devuelve |
|---|---|---|
| `POST rutaLogin` | `{ <camposLogin.usuario>, <camposLogin.clave> }` | `{ accessToken }` o `{ token }`. 400/401/403 si son incorrectas |
| `GET rutaPerfil` | `Authorization: Bearer <token>` | `{ user \| usuario: { name \| nombre, email \| correo }, permissions \| permisos: [...], roles \| rol }` |

Si la API solo devuelve roles, `permisosPorRol` (en `config.json`) los traduce: `{ "ADMIN": ["*"], "LECTURA": ["ventas:read"] }`.

**Permisos** (texto): `<modulo>:access` decide si el módulo aparece; `<modulo>:read`/`<modulo>:write` los usa el
`menu.json` del micro para mostrar u ocultar pantallas. Comodines `<modulo>:*` y `*`.

```json
{ "items": [
  { "label": "Listado", "path": "listado", "permission": "inventario:read" },
  { "label": "Nuevo",   "path": "nuevo",   "permission": "inventario:write" }
] }
```

**Flujo**: login → perfil → el shell lee `mfes.json`, descarta los módulos sin permiso, descarga el `menu.json` de cada
uno (solo el menú; el código se descarga al abrir el módulo) y filtra las pantallas. Entrar directo a un módulo sin
permiso muestra «No tienes acceso».

**Token**: solo en el shell (`sessionStorage`). La sesión se cierra sola cuando el token vence o cuando un micro avisa
`mfe:unauthorized`. Cualquier script de la página podría pedirlo: se mitiga con la CSP del shell y con tokens de vida
corta; si necesitas más, usa una cookie `HttpOnly` emitida por tu API.

**Seguridad**: ocultar módulos o pantallas es solo experiencia de usuario. La API valida los permisos en cada petición.

## Tema y colores

El shell define variables CSS en `:root` y las cambia con `data-theme="dark"`. Con `colorMarca` en `config.json`,
reemplaza `--brand`, `--brand-contrast` y `--brand-soft` en ambos temas. Los micros usan las variables con un valor de
respaldo para cuando corren solos:

| Variable | Uso |
|---|---|
| `--bg`, `--surface`, `--surface-2` | fondo de página, tarjetas, superficies secundarias |
| `--text`, `--text-muted` | texto principal y secundario |
| `--brand`, `--brand-contrast`, `--brand-soft` | color de marca, texto sobre la marca, fondo suave |
| `--border`, `--danger`, `--danger-soft` | bordes, errores |
| `--radius`, `--radius-sm`, `--font` | radios y tipografía |

Ejemplo: `background: var(--brand, #4338ca); color: var(--brand-contrast, #fff);`.

## Rutas internas del micro

El shell maneja `/:modulo/*`. La raíz del micro elige la pantalla con un `@switch` sobre `path`; para pedir otra
pantalla usa `shell.navegar('nuevo')`. No uses el router de Angular dentro del micro (pelearía con el del shell).

## Producción

1. Cada micro se publica en su URL (imagen nginx con CORS hacia el origen del shell, `ORIGEN_SHELL`).
2. El shell recibe las URLs por variables (`URL_MICRO_<MODULO>`) y la CSP por `ORIGENES_MICROS` y `ORIGENES_API`.
3. `remoteEntry.json`, `menu.json` y `config.json` tienen nombre fijo y se sirven con `Cache-Control: no-cache`; los chunks con
   hash, con caché larga e `immutable`.

## Costos de este enfoque

Cada micro trae su propio Angular (≈ 110 kB minificado). A cambio, los micros son independientes: se construyen,
prueban, versionan y despliegan por separado.
