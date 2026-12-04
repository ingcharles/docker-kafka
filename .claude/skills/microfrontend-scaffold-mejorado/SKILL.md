---
name: microfrontend-scaffold-mejorado
description: Crea y amplía proyectos de microfrontends Angular 22+ (un shell y micros como Web Components) con arquitectura por capas, SOLID, los 15 factores (12 + API primero, telemetría y seguridad), pruebas con cobertura mínima, ESLint con reglas de capas, versiones fijas y despliegue en contenedor nginx configurado por variables de entorno. Úsalo cuando el usuario pida un frontend o proyecto de microfrontends Angular, shell, host, micro, MFE, agregar un módulo/micro a un shell existente, o pantallas nuevas dentro de un micro, aunque no diga "skill". Para mezclar Angular con React o Vue usa el skill microfrontend-scaffold.
---

# Microfrontends Angular con buenas prácticas (shell + micros)

Un script genera el proyecto completo, con calidad desde el primer día. Cada micro es un **Web Component**
(`<micro-modulo>`) publicado como un bundle; el shell lee `mfes.json` en tiempo de ejecución y lo carga según la URL
(`/modulo/pantalla`). Agregar un micro no requiere tocar el código del shell.

## Cómo usarlo

Requisitos: **Node ^22.22.3, ^24.15.0 o >=26** (lo exige Angular 22) y npm. Si el Node es más viejo, el script lo dice y
se detiene: no bajes la versión de Angular sin que el usuario lo pida.

```bash
# Proyecto nuevo (las apps se crean en paralelo; tarda unos minutos por las instalaciones)
node <ruta-del-skill>/scripts/mfe.mjs init facturacion-frontend --shell facturacion \
  --micro emision-comprobantes --micro inventario

# Dentro del proyecto: agregar otro micro (el proyecto trae su copia del generador en tools/)
node tools/mfe.mjs add reportes

npm start          # shell + micros + API de ejemplo → http://localhost:4200
npm run lint       # ESLint con reglas de capas, en todas las apps
npm test           # Vitest con cobertura mínima 80 % en dominio y aplicación
npm run build      # producción
npm run auditar    # npm audit (altas y críticas)
```

Opciones de `init`: `--shell <nombre>` (por defecto `principal`), `--micro <modulo>` (repetible), `--angular-version`
(por defecto `22`), `--idioma` (por defecto `es-EC`; fija `LOCALE_ID` y el formato de números y fechas).

## Nombres

| Qué | Forma | Ejemplo |
|---|---|---|
| Carpeta del shell | `shell-<nombre>` | `shell-facturacion` |
| Carpeta y etiqueta del micro | `micro-<modulo>` | `micro-emision-comprobantes`, `<micro-emision-comprobantes>` |
| Ruta en el shell | `/<modulo>/<pantalla>` | `/emision-comprobantes/factura` |
| Permisos | `<modulo>:access`, `<modulo>:read`, `<modulo>:write`, `<modulo>:*`, `*` | `inventario:write` |

- El `<modulo>` va en minúsculas con guion medio y **nombra el contexto de negocio y su función**
  (`emision-comprobantes`, `consulta-comprobantes`, `configuracion-empresa`, `cuenta-usuario`), no una pantalla suelta.
- Un micro agrupa las pantallas que cambian juntas y que mantiene el mismo equipo. Si dos grupos de pantallas tienen
  ritmos o permisos distintos (emitir frente a consultar), van en micros distintos.
- **No** pongas el prefijo en el comando: el generador lo agrega y rechaza `micro-…` o `shell-…`.
- Código en español con verbo en infinitivo (`cargarRegistros`, `obtenerToken`), predicados `es…`/`tiene…`/`puede…`,
  excepto las convenciones de Angular (`ngOnInit`, `inject`, `signal`, `handleError`). Los campos de los contratos
  públicos (`mfes.json`, `menu.json`, eventos `mfe:*`) se mantienen como están para no romper micros existentes.

## Qué hacer cuando el usuario lo pide

1. Pregunta **una sola vez** lo que falte: nombre de la carpeta, nombre del shell y lista de módulos (aplica la regla de
   nombres de arriba y propón los módulos según las funciones del negocio).
2. Verifica `node -v` contra los requisitos. Ejecuta `init` (o `add`) en segundo plano si tu herramienta tiene
   timeout corto, y revisa el log.
3. Verifica: `npm run lint`, `npm test` y `npm run build` sin errores; después `npm start` y que el shell carga cada
   micro. Si algo no se puede ejecutar (sin red, Node viejo), dilo claramente.
4. Responde con un resumen breve: apps creadas, puertos, comandos y qué quedó verificado.

## Arquitectura de cada app (obligatoria)

```
src/app/
  dominio/          modelos y reglas puras, sin Angular ni rxjs               → pruebas unitarias
  aplicacion/       fachadas/servicios con signals + puertos (InjectionToken) → pruebas con dobles en memoria
  infraestructura/  adaptadores: *-http.ts, navegador, puente con el shell    → implementan los puertos
  presentacion/     componentes; solo leen fachadas y delegan acciones
  app.config.ts     raíz de composición: el ÚNICO lugar que une puertos e implementaciones
```

ESLint (`eslint.config.mjs`) **falla** si `dominio` importa Angular u otra capa, si `aplicacion` importa
`infraestructura`, `presentacion` o `HttpClient`, o si `presentacion` importa un adaptador `*-http` o `HttpClient`.
Detalle, ejemplos y cómo aplicar SOLID: `references/arquitectura.md`.

- **Componentes standalone**, sin `NgModule` y sin escribir `standalone: true`.
- **Un componente = tres archivos** (`.ts`, `.html`, `.css`) con `templateUrl` y `styleUrl`; prohibido `template:`,
  `styles:` y `<style>` en el HTML.
- La raíz del micro usa `ViewEncapsulation.ShadowDom`. En el shell, `ViewEncapsulation.None` solo donde el estilo debe
  alcanzar contenido proyectado o clases de librerías (`routerLinkActive`).
- Estado con **signals**; formularios **reactivos tipados** (`FormControl<string>` con `nonNullable`).
- Nada de `innerHTML` con datos del usuario. Ningún componente llama a la API: lo hace un adaptador detrás de un puerto.
- Todo error que ve el usuario pasa por `obtenerMensajeDeError` de `comun`: texto del catálogo y su código, nunca un stack.
- Lógica nueva = prueba nueva. Las pruebas usan los dobles de `aplicacion/dobles-en-memoria.ts` (mismo contrato que el
  adaptador real), no `HttpClientTestingModule` ni espías sobre `fetch`.

## Librería `comun`

`comun/` es TypeScript **sin framework** (errores de API, `traceparent`, permisos), con sus propias pruebas. El shell y
los micros la importan como `@<proyecto>/comun` (dependencia `file:../comun`). Ahí va el código de dominio que comparten
varios micros (por ejemplo, validar una cédula o formatear dinero). Los micros **nunca** se importan entre sí: se
comunican por eventos `mfe:*`.

## Sesión, permisos y menú

- El shell es dueño de la sesión: login (`POST rutaLogin`), perfil (`GET rutaPerfil`) y token en `sessionStorage`.
  Los micros piden el token y los permisos al shell por eventos y, ante un 401, avisan con `mfe:unauthorized`.
- Si la API devuelve **roles** en vez de permisos, la tabla `permisosPorRol` de `config.json` los traduce (agregar un
  rol es configuración, no código).
- Los nombres de campos del login (`camposLogin`) y del perfil se adaptan en `cliente-autenticacion-http.ts`.
- Ocultar un menú o un botón **no es seguridad**: la API valida cada petición.

## Configuración, color de marca y telemetría

- Todo lo que cambia por ambiente está en `public/config.json` (desarrollo) y, en el contenedor, se genera desde
  **variables de entorno** al arrancar (`despliegue/05-valores-por-defecto.envsh` lista cada variable con su valor por
  defecto). Una sola imagen sirve para todos los ambientes. Nada de `environment.ts` con URLs.
- `colorMarca` (`#rrggbb`) cambia el color del shell y de los micros en tiempo de ejecución: se derivan el tono suave,
  el texto legible (contraste AA) y la versión del tema oscuro (`dominio/color-marca.ts`). Un solo color basta.
- Telemetría con **Grafana Faro** (errores, Web Vitals) si `telemetria.url` tiene valor, sin datos personales: no se
  identifica al usuario y se quitan `?…`/`#…` de las URLs. Los micros reportan sus errores con `mfe:error`.

## Despliegue

Cada app trae `Dockerfile` (multi-etapa → `nginx-unprivileged`, puerto 8080, sin root, `/salud`) y `despliegue/` con la
plantilla de nginx (CSP, HSTS, `nosniff`, caché correcta, logs JSON por stdout con `traceparent`) y las plantillas de los
JSON. Se construye desde la raíz: `docker build -f <app>/Dockerfile -t <app>:<version> .`. Detalle y variables:
`references/despliegue.md`.

## Reglas al modificar lo generado

- Cada micro debe correr solo (`npm run dev:solo`) y probarse solo.
- Módulos nuevos con `node tools/mfe.mjs add <modulo>`; sus pantallas en su `public/menu.json`. No se edita el shell.
- Pantalla nueva dentro de un micro: componente en `presentacion/`, caso de uso en una fachada de `aplicacion/`, reglas
  en `dominio/`, acceso a la API en un adaptador `infraestructura/*-http.ts` detrás de un puerto, y la ruta en el
  `@switch` de `presentacion/raiz.html` y en `menu.json`.
- Migas de pan: la fachada llama `shell.ponerMigas([{ label }])`, y `[]` para volver.
- Versiones: Angular, `@angular/elements`, `angular-eslint` y TypeScript **iguales** en todas las apps; versiones
  exactas (`.npmrc` con `save-exact=true`) y `package-lock.json` versionado. No bajes versiones sin que el usuario lo pida.
- Antes de dar algo por terminado: `npm run lint`, `npm test` y `npm run build` en verde.

## Problemas frecuentes

| Síntoma | Causa / solución |
|---|---|
| "Tu Node … no sirve para Angular 22" | Actualizar Node (^22.22.3, ^24.15.0 o >=26), p. ej. `nvm install 24` y `nvm use`. |
| `npm error … edgesOut` o `ERESOLVE` | El script reintenta con `--legacy-peer-deps`. |
| `spawnSync …esbuild.exe EPERM` al instalar (Windows) | La carpeta está bajo `%TEMP%` y el antivirus o la política bloquea ejecutables ahí. Generar el proyecto en otra carpeta. |
| `npm install` se queda colgado sin error | Red con proxy que no responde a la auditoría: el script instala con `--no-audit`; audita aparte con `npm run auditar`. |
| "No se pudo cargar http://localhost:42xx/main.js" | El micro aún no termina su primer build. Esperar y recargar. |
| "No se pudo leer config.json del micro" | Falta `public/config.json` en el micro o el contenedor no recibió `API_URL`. |
| La CSP bloquea un micro en producción | Agregar su origen a `ORIGENES_MICROS` (y la API a `ORIGENES_API`) en el shell. |
| `ng test` falla por cobertura | Falta probar dominio o aplicación: el umbral es 80 % (líneas, ramas, funciones, sentencias). |

## Más detalle

- `references/contrato.md`: contrato shell ↔ micro (manifiesto, eventos, menú, tema, migas).
- `references/arquitectura.md`: capas, SOLID con ejemplos, 15 factores y cómo se cumplen.
- `references/despliegue.md`: imagen, variables de entorno, CSP, Kubernetes y CI.
- `references/federation-alternativa.md`: cuándo conviene Native Federation en vez de Web Components.
