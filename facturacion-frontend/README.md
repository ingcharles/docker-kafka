# facturacion-frontend

Microfrontends Angular 22: un **shell** y varios **micros** (Web Components) que el shell carga en
tiempo de ejecución según `shell-facturacion/public/mfes.json`. Código compartido sin framework en `comun/`.

| App | Puerto | Carpeta | Etiqueta | Módulos del menú que atiende |
|---|---|---|---|---|
| shell | 4200 | `shell-facturacion/` | — | — |
| administracion | 4201 | `micro-administracion/` | `<micro-administracion>` | `configuracion-empresa`, `plantillas-correo`, `administracion-accesos`, `cuenta-usuario` |
| inventario | 4205 | `micro-inventario/` | `<micro-inventario>` | `inventario` |
| ventas | 4206 | `micro-ventas/` | `<micro-ventas>` | `clientes`, `emision-comprobantes`, `consulta-comprobantes`, `reportes` |
| super-administracion | 4210 | `micro-super-administracion/` | `<micro-super-administracion>` | `super-administracion` |

Un micro agrupa varios módulos del menú (`modulo.codigo` en la base). **Qué micro dibuja cada módulo se declara solo en
`mfes.json` del shell** (`modulos`): la base de datos (`modulo`, `opcion_menu`, permisos) no sabe de micros, así que mover una
pantalla de un micro a otro no toca la base ni los permisos. La URL `/<modulo>/<pantalla>` abre el micro que atiende a ese
módulo y le pasa los atributos `modulo` y `path`.

## Comandos

```bash
npm run install:all          # (al clonar) comun + todas las apps con npm ci
npm start                    # shell + micros + API de ejemplo → http://localhost:4200
npm run lint                 # ESLint (incluye las reglas de capas) en todas las apps
npm test                     # pruebas con cobertura mínima 80 % en dominio y aplicación
npm run build                # compilación de producción
npm run auditar              # npm audit (vulnerabilidades altas o críticas)
node tools/mfe.mjs add <modulo>   # agrega micro-<modulo> (un micro con varios módulos: "modulos" en mfe.config.json)
```

Cada micro también corre solo: `cd micro-<modulo> && npm run dev:solo`.

## Arquitectura de cada app

```
src/app/                       (micro de un solo módulo: las cuatro capas aquí mismo)
  dominio/          modelos y reglas puras (sin Angular)            → pruebas unitarias
  aplicacion/       fachadas/servicios con signals + puertos        → pruebas con dobles en memoria
  infraestructura/  adaptadores (HTTP, navegador, puente)           → implementan los puertos
  presentacion/     un componente por carpeta (.ts y .html); los estilos van en una hoja general
  <carpeta>/interfaces/  una interface por archivo (y <carpeta>/tipos/ para cada type) en la funcionalidad que la usa
  app.config.ts     raíz de composición: une puertos e implementaciones

src/app/<modulo>/{dominio,aplicacion,infraestructura,presentacion}   (micro con varios módulos: un corte por módulo)
src/app/raiz/       elige la raíz del módulo según el atributo "modulo"
src/estilos/<modulo>.css   hoja general de cada módulo
```
Interceptores, manejador de errores y puente con el shell (`mfe:*`) son comunes a todos los micros y viven en `ui/src/nucleo`.

ESLint falla si una capa importa otra que no debe. Detalle en el skill: `references/arquitectura.md`.

## Configuración y despliegue

- Desarrollo: `public/config.json` (y `mfes.json` en el shell).
- Contenedor: `docker build -f <app>/Dockerfile -t <app>:<version> .` desde esta carpeta. Al arrancar, los JSON se
  generan desde variables de entorno (lista y valores por defecto en `<app>/despliegue/05-valores-por-defecto.envsh`).
- Usuarios de la API de ejemplo: **admin / admin**, **demo / demo** (solo lectura) o **<modulo> / <modulo>**.
  Con tu API real: `"api": { "mock": false }` en `mfe.config.json` y `apiUrl` en la configuración.
