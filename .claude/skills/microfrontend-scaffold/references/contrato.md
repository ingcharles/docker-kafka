# Contrato micro ↔ shell

## Qué publica cada micro
Un bundle ES que, al cargarse, registra un custom element con el nombre `mfe-<nombre>`.

| Framework | Salida | Cómo se registra |
|---|---|---|
| React (Vite, modo librería) | `dist/mfe-<n>.js` + `.css` | `class extends HTMLElement` + `createRoot(this)` |
| Vue (Vite, modo librería) | `dist/mfe-<n>.js` + `.css` | `class extends HTMLElement` + `createApp(App).mount(this)` |
| Angular 21+ (`@angular/elements`) | `dist/<proyecto>/browser/main.js` | `createApplication` + `createCustomElement` (ShadowDom) |

El atributo `path` del elemento contiene la pantalla actual (`observedAttributes` en React/Vue; `input()` en Angular). Cada micro sirve su carpeta de salida (incluido `menu.json`) con CORS (`tools/serve.mjs`) mientras se recompila en modo watch.

## mfes.json (en `shell/public/`)
```json
{
  "orders": {
    "label": "Orders",
    "tag": "mfe-orders",
    "script": "http://localhost:4201/mfe-orders.js",
    "style": "http://localhost:4201/mfe-orders.css"
  }
}
```
`style` es opcional (Angular no lo usa). La clave (`orders`) es la ruta del shell: `/orders`.

## Cómo carga el shell
`mfe-loader.ts` (idéntico en los tres shells): lee `/mfes.json`, inserta `<link>` y `<script type="module">` una sola vez, espera `customElements.whenDefined(tag)` y el componente `MfeHost` inserta `<mfe-orders>` en la página. Al salir de la ruta lo retira.

## Comunicación
- Shell → micro: atributos/propiedades del elemento.
- Micro → shell u otros micros: `CustomEvent` en `window` con prefijo `mfe:` y payload tipado documentado en el README.
- No compartir stores globales entre micros.

## Login, permisos y menú

**API que necesita el shell** (propia, con JWT; URL y rutas en `shell/public/config.json`):

| Endpoint | Recibe | Devuelve |
|---|---|---|
| `POST /auth/login` | `{ username, password }` | `{ accessToken }` (JWT). 401/400/403 si son incorrectas |
| `GET /auth/me` | `Authorization: Bearer <jwt>` | `{ user: { name, email }, permissions: ["orders:access", "orders:read", ...] }`. 401 si el token no vale |

Si tu API usa otros nombres de campo, edita solo `toSession()` en `shell/src/session.ts` (acepta también `token`, `roles` y claims del JWT como respaldo). La API debe permitir CORS desde el dominio del shell (`Authorization`, `Content-Type`).

**Permisos** (texto): `orders:access` decide si el módulo aparece; `orders:read`/`orders:write` los usa el `menu.json` del micro para mostrar u ocultar pantallas. Comodines: `orders:*` (todo el módulo) y `*` (todo). Se configuran en `mfes.json` (`"permission"` del módulo) y en `public/menu.json` de cada micro:

```json
{ "items": [
  { "label": "Listado", "path": "listado", "permission": "orders:read" },
  { "label": "Nuevo",   "path": "nuevo",   "permission": "orders:write" }
] }
```

**Flujo**: login → `/auth/me` → el shell lee `mfes.json`, descarta los módulos sin permiso, descarga el `menu.json` de cada uno (solo el menú; el código del micro se descarga al abrirlo) y filtra las pantallas. URL final: `/<módulo>/<pantalla>`; el micro recibe `<pantalla>` en el atributo `path` y puede cambiarla con `navigate('nuevo')`. Entrar directo a un módulo sin permiso muestra «No tienes acceso».

**Token**: lo guarda solo el shell (`sessionStorage`; se borra al cerrar la pestaña). Los micros lo piden con `getToken()` (evento `mfe:token-request`) para llamar a la API. La sesión se cierra sola cuando el JWT vence o cuando un micro avisa `mfe:unauthorized`. Riesgo asumido: cualquier script de la página puede pedir el token (igual que ocurre con cualquier token accesible al navegador); si necesitas más protección, usa cookie `HttpOnly` desde tu API.

**Seguridad**: ocultar módulos o pantallas es solo experiencia de usuario. La API y cada micro deben validar los permisos en cada petición.

## Migas de pan
El shell muestra `Inicio › <Módulo> › <Pantalla>` según la URL y el `menu.json`. Cada micro puede añadir niveles con un evento (ya envuelto en `shell.ts` dentro de cada micro):

```ts
// micro → shell
window.dispatchEvent(new CustomEvent('mfe:breadcrumb', {
  detail: { mfe: 'orders', items: [{ label: 'Pedido #123' }] },   // [] para volver al nivel del micro
}));

// shell → micro (el usuario pulsó la miga del micro): volver a la pantalla principal
window.addEventListener('mfe:breadcrumb-root', (e) => { if (e.detail.mfe === 'orders') volver(); });
```

Reglas que aplica el shell: máximo 5 niveles y 60 caracteres por etiqueta; el texto siempre se muestra como texto (nunca HTML); `href` solo se acepta si es interno (`#/ruta` o `/ruta`), cualquier otro se descarta y el nivel queda sin enlace; se ignoran eventos cuyo `mfe` no sea el micro abierto; al cambiar de micro los niveles se reinician. Conviene usar `href` con hash (`#/pedido/123`) para no recargar la página.

## Tema y colores para los micros
El shell define variables CSS en `:root` y las cambia con `data-theme="dark"`. Los micros deben usarlas (con un valor de respaldo para cuando corren solos) en vez de colores fijos:

| Variable | Uso |
|---|---|
| `--bg`, `--surface`, `--surface-2` | fondo de página, tarjetas, superficies secundarias |
| `--text`, `--text-muted` | texto principal y secundario |
| `--brand`, `--brand-contrast`, `--brand-soft` | color de marca, texto sobre marca, fondo suave de marca |
| `--border`, `--danger`, `--danger-soft` | bordes, errores |
| `--radius`, `--radius-sm`, `--font` | radios y tipografía |

Ejemplo: `background: var(--brand, #4338ca); color: var(--brand-contrast, #fff);`. Para reaccionar por código al cambio de tema: `window.addEventListener('mfe:theme', e => e.detail /* 'light' | 'dark' */)`.

## Rutas internas del micro
El shell maneja `/:mfe`. Si un micro necesita sub-rutas, usar hash o router en memoria dentro del micro, para no pelear con el router del shell.

## Producción
1. Compilar cada micro (`npm run build`) y publicarlo en su URL (CDN o servidor estático con CORS hacia el dominio del shell).
2. Crear un `mfes.json` de producción con esas URLs (por ambiente) y desplegarlo junto al shell.
3. Nombres de archivo estables (`mfe-<n>.js`, `main.js`): configurar `Cache-Control` corto/`no-cache` en esos archivos o versionar la carpeta y cambiar la URL en `mfes.json`.

## Costos de este enfoque
Cada micro trae su propio framework (React ≈ 300 kB, Angular ≈ 110 kB minificado, Vue ≈ 85 kB en el bundle de ejemplo). A cambio, los micros son totalmente independientes y se pueden mezclar frameworks y versiones.
