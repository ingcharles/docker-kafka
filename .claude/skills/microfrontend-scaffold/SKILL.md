---
name: microfrontend-scaffold
description: Crea en ~1 minuto una arquitectura de microfrontends con un shell (contenedor) y varios micros, cada uno en Angular 21+, React o Vue (se pueden mezclar), usando un script generador ya probado. Úsalo SIEMPRE que el usuario mencione microfrontend, micro front-end, MFE, shell, host, remote, micros, module federation o native federation, o quiera crear un proyecto nuevo con shell + micros, agregar un micro a un shell existente o mezclar Angular con React o Vue, aunque no diga la palabra "skill".
---

# Microfrontends: shell + micros (Angular 21+ / React / Vue)

Un script genera todo el proyecto en paralelo y funciona sin tocar código a mano. Cada micro es un **Web Component** (`<mfe-nombre>`) publicado como un bundle JS; el shell lee `public/mfes.json` en runtime y carga el micro según la URL (`/orders`, `/customers`…). Por eso el shell y los micros pueden ser de frameworks distintos y agregar un micro no requiere editar el shell.

## Cómo usarlo

El script está en `scripts/mfe.mjs` de este skill (Node 20.19+ / 22.12+ y npm; Angular `latest` puede exigir un Node más nuevo y el script avisa).

```bash
# Proyecto nuevo (todo se crea en paralelo, ~1 min)
node <ruta-del-skill>/scripts/mfe.mjs init mi-app --shell angular \
  --micro orders:react --micro customers:vue --micro billing:angular

# Dentro del proyecto creado: agregar otro micro (el proyecto trae su propia copia en tools/)
node tools/mfe.mjs add reports vue

# Levantar shell + todos los micros → http://localhost:4200
npm start
```

Frameworks válidos: `angular`, `react`, `vue`. Nombres de micro: minúsculas, números y guiones. Puertos automáticos: shell 4200, micros 4201, 4202…

## Qué hacer cuando el usuario lo pide

1. Pregunta **una sola vez** lo que falte: nombre de la carpeta, framework del shell y lista de micros con su framework. Defaults si no sabe: shell Angular y un micro de ejemplo.
2. Ejecuta `init` (o `add` si ya existe el proyecto). Si tu herramienta tiene timeout corto, lánzalo en segundo plano y revisa el log.
3. Verifica con `npm start` que el shell carga cada micro; si no puedes ejecutar algo (sin red, por ejemplo), dilo claramente.
4. Responde con un resumen breve: apps creadas, puertos, comandos.

## Login con JWT y menús por permisos (ya incluido en los tres frameworks)

- El shell muestra **login** al entrar, guarda el JWT (solo el shell, en `sessionStorage`) y, según los permisos del usuario, arma el menú con los módulos permitidos. Cada micro publica su submenú en `public/menu.json` (`Módulo › Listado / Nuevo …`).
- La API (propia, con JWT) solo necesita dos endpoints: `POST /auth/login` → `{ accessToken }` y `GET /auth/me` → `{ user: { name }, permissions: [...] }`. Se configura en `shell/public/config.json` y, si tus campos se llaman distinto, se ajusta en `session.ts` (función `toSession`).
- Permisos como texto: `orders:access` (ver módulo), `orders:read`, `orders:write`; comodines `orders:*` y `*`.
- Rutas con pantallas: `/orders/listado`. El micro recibe la pantalla en el atributo `path` (cambia sin recargar) y puede pedir navegar con `navigate('nuevo')`. Cada micro trae `shell.ts` con `getToken()`, `userName()`, `navigate()`, `unauthorized()` y las migas.
- Sesión: se restaura al recargar, se cierra sola al vencer el token o si la API/micro responde 401, y `landing: "first"` en `config.json` abre la primera pantalla permitida al entrar.
- `npm start` levanta también una API de ejemplo (`tools/mock-api.mjs`; usuarios `admin/admin`, `demo/demo` y uno por micro). Con tu API real: `"api": { "mock": false }` en `mfe.config.json`.
- Ocultar un ítem del menú **no es seguridad**: la API y cada micro deben validar permisos por su cuenta.

## Diseño del shell (ya incluido en los tres frameworks)

- **Responsivo**: en escritorio (≥ 900 px) menú lateral fijo; en tableta y móvil, barra superior con botón de menú y panel deslizable (se cierra con Escape, al tocar fuera o al navegar).
- **Paleta armónica**: una sola familia de color (índigo) con neutros del mismo matiz; el tema oscuro es el espejo del claro. Respeta el tema del sistema y recuerda la elección del usuario (botón ◐).
- **Accesible**: `aria-expanded`, `aria-current`, foco visible, contraste AA, respeta `prefers-reduced-motion` y zonas seguras de móviles con notch.
- **Migas de pan** sobre el contenido: `Inicio › Micro` automático y, si el micro lo pide, niveles extra (`Inicio › Orders › Pedido #123`). En móvil los niveles intermedios se resumen en «…». Ver contrato en `references/contrato.md`.
- Página de inicio con tarjetas por micro, estado "Cargando…" y mensaje de error estilizado.
- Todo el estilo vive en `shell/src/styles.css` (variables en `:root`). Para cambiar la marca basta con editar `--brand` y `--brand-soft`.
- Los micros heredan esas variables (incluso el de Angular dentro de Shadow DOM); ver `references/contrato.md`.

## Reglas de Angular (obligatorias; ya cumplen las plantillas)

- **Componentes standalone**: nunca `NgModule`. Angular 21 ya es standalone por defecto, así que no se escribe `standalone: true`.
- **Un componente = tres archivos**: `nombre.ts`, `nombre.html` y `nombre.css`, con `templateUrl` y `styleUrl`. Prohibido `template:` y `styles:` inline y los bloques `<style>` dentro del HTML.
- Estilos de un componente que se aplican a su contenido proyectado o a clases de librerías (p. ej. `routerLinkActive`): `encapsulation: ViewEncapsulation.None`. Los micros usan `ShadowDom`.
- Los estilos compartidos (tokens `:root`, `.btn`, `.alert`, `.loading`…) viven en `styles.css`; lo propio de cada componente, en su `.css`.
- Al agregar un componente en las plantillas (`assets/templates/*-angular`), crear los tres archivos; el generador copia todo el árbol.

## Este proyecto (Rendición de Cuentas, CPCCS)

- El shell oficial es `FrontEnd/mf-shell` (Native Federation, standalone, estilos de `frontend-design`). El generador de esta skill **no** se usa para el shell; solo sirve de referencia o para micros web-component.
- La autenticación es Keycloak/OIDC, no el JWT de ejemplo: el shell obtiene el token por OIDC y los micros lo piden con `getToken()`. Ignorar `tools/mock-api.mjs` fuera de desarrollo local.
- Diseño: seguir la skill `frontend-design` y la paleta del CPCCS (ultramar `#1D3F9B`, bandera `#E9A800`); no dejar los tokens índigo de ejemplo.

## Versiones de Angular en shell y micros (Native Federation)

- Con Native Federation el shell y los micros comparten `@angular/core` como *singleton*. Las versiones deben ser **idénticas** en todos (`@angular/*`, `@angular/build`, `@angular/cli`, `@angular-architects/native-federation`, TypeScript). Un micro nuevo creado con `ng new` trae la última versión y rompe con `NG0203`: fijar versiones exactas en su `package.json` y usar `npm install --legacy-peer-deps` si npm protesta por dependencias opcionales cruzadas.
- `ng test` del micro: apuntar `buildTarget` a `<proyecto>:esbuild:development` (el builder de federación no lo soporta).
- Un micro que deba quedarse en otra versión de Angular se integra como Web Component (con su propio Angular), no con `loadChildren`.

## Versiones (requisito del usuario)

- **Angular ≥ 21**: el script usa `@angular/cli@latest` y aborta si instala menos de 21. Con Node 24.14 `latest` falla; usar `--angular-version 21`.
- **React y Vue**: siempre la última versión (`npm install` sin fijar).
- No bajes versiones ni cambies de framework sin que el usuario lo pida.

## Reglas de arquitectura al modificar lo generado

- Cada micro debe poder correr solo (`npm run dev:solo` dentro de su carpeta).
- Los micros no se importan entre sí. Para hablar usan eventos: `window.dispatchEvent(new CustomEvent('mfe:nombre', { detail }))`.
- El shell es dueño de la autenticación; los micros no implementan login: piden el token con `getToken()` (de `shell.ts`) y lo envían a la API en `Authorization: Bearer`. Si la API responde 401, llaman `unauthorized()`.
- Módulos nuevos **no** se agregan al código del shell: solo a `mfes.json` (lo hace `add`); sus pantallas van en el `menu.json` del micro.
- Migas de pan (`Inicio › Módulo › Pantalla` automáticas): el micro llama a `setBreadcrumb([{ label: 'Pedido #123' }])` (desde `shell.ts`, ya incluido en cada micro) y `setBreadcrumb([])` para volver. No toques el componente de migas del shell.
- Estilos: Angular usa ShadowDom (aislado). En React/Vue usa clases con prefijo del micro para evitar choques.
- Producción: publicar cada micro en su URL y usar un `mfes.json` con esas URLs (ver `references/contrato.md`).

## Problemas frecuentes

| Síntoma | Causa / solución |
|---|---|
| "Tu versión de Node es muy antigua para Angular" | Actualizar Node, o usar `--angular-version 21`. |
| `npm error Cannot read properties of null (reading 'edgesOut')` | Bug de npm 10.9; el script ya reintenta con `--legacy-peer-deps`. |
| El shell dice "No se pudo cargar http://localhost:42xx/…" | El micro aún no termina su primer build o no está levantado. Esperar y recargar. |
| Cambié un micro y no se ve en el shell | Se recompila solo; recarga el navegador. |

## Más detalle

- `references/contrato.md`: cómo funciona el contrato, formato de `mfes.json`, eventos, despliegue.
- `references/federation-alternativa.md`: cuándo conviene Native/Module Federation (todo el mismo framework y dependencias compartidas) en vez de Web Components.
