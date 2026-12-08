# Despliegue

## Imagen

Cada app trae su `Dockerfile` (multi-etapa). Se construye desde la **raíz del proyecto**, porque incluye `comun/`:

```bash
docker build -f shell-facturacion/Dockerfile -t shell-facturacion:1.0.0 .
docker build -f micro-inventario/Dockerfile -t micro-inventario:1.0.0 .
```

- Etapa 1 (`node:24-alpine`): `npm ci` y build de `comun`, después `npm ci` y `ng build` de la app.
- Etapa 2 (`nginxinc/nginx-unprivileged:1.28-alpine`): usuario 101, puerto 8080, `HEALTHCHECK` contra `/salud`.
- En CI fija las imágenes base por digest (`--build-arg IMAGEN_NODE=node@sha256:…`) o tómalas del proxy de tu registro.
- Etiqueta cada imagen con la versión (o el commit) y no la reutilices: una etiqueta = un contenido.

## Configuración al arrancar

Scripts que nginx ejecuta al iniciar (`/docker-entrypoint.d/`):

1. `05-valores-por-defecto.envsh`: exporta el valor por defecto de cada variable que no venga del ambiente.
2. `20-envsubst-on-templates.sh` (de la imagen): genera `default.conf` desde `nginx.conf.template`.
3. `40-configuracion.sh`: genera `config.json` (y en el shell `mfes.json`) desde sus `*.json.template`.

### Variables del shell

| Variable | Uso |
|---|---|
| `API_URL` | URL base de la API de autenticación |
| `RUTA_LOGIN`, `RUTA_PERFIL` | rutas de login y perfil |
| `CAMPO_USUARIO`, `CAMPO_CLAVE` | nombres de los campos del login en la API |
| `PANTALLA_INICIAL` | `portada` o `primera` |
| `PERMISOS_POR_ROL` | JSON, p. ej. `{"ADMIN":["*"],"LECTURA":["inventario:read"]}` |
| `COLOR_MARCA` | `#rrggbb` (vacío = paleta por defecto) |
| `TELEMETRIA_URL`, `NOMBRE_APP`, `VERSION_APP`, `AMBIENTE` | Grafana Faro (vacío = sin telemetría) |
| `URL_MICRO_<MODULO>` | URL base de cada micro (`remoteEntry.json` y `menu.json` cuelgan de ella) |
| `ORIGENES_API`, `ORIGENES_MICROS`, `ORIGEN_TELEMETRIA` | orígenes permitidos en la CSP (separados por espacio) |

### Variables de cada micro

| Variable | Uso |
|---|---|
| `API_URL` | URL base de la API del micro |
| `ORIGEN_SHELL` | origen permitido por CORS (el del shell; `*` solo en desarrollo) |

## Cabeceras

- Shell: `Content-Security-Policy` (solo scripts propios y de `ORIGENES_MICROS`; conexiones a la API, micros y
  telemetría; `frame-ancestors 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`. `style-src` permite `'unsafe-inline'` porque Angular inserta los estilos de
  los componentes con `<style>`.
- Micro: `Access-Control-Allow-Origin: $ORIGEN_SHELL`, `Cross-Origin-Resource-Policy`, `nosniff`.
- Caché: `index.html`, `*.json` (incluido `remoteEntry.json`), `main.js` y `styles.css` con `no-cache`; los archivos con hash, un año e `immutable`.

## Kubernetes

- Un `Deployment` + `Service` por app; un `Ingress` para el shell y otro (o rutas) para los micros.
- La configuración en un `ConfigMap` usado con `envFrom`. Si el pod usa `readOnlyRootFilesystem: true`, monta
  `config.json` (y `mfes.json`) desde el `ConfigMap` con `subPath` y añade `emptyDir` en `/tmp` y
  `/etc/nginx/conf.d`.
- Sondas: `readinessProbe` y `livenessProbe` con `GET /salud` en el puerto 8080.
- `securityContext`: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`.

## CI sugerido (por app)

1. `npm ci` (comun y la app) → `npm run lint` → `npm test` (cobertura mínima) → `npm run build`.
2. `npm audit --audit-level=high`.
3. `docker build` con etiqueta de versión → escaneo de la imagen en el registro → publicación.
4. Actualizar la versión en el repositorio de despliegue (GitOps).
