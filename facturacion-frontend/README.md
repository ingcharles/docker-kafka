# facturacion-frontend

Microfrontends Angular 22: un **shell** y varios **micros** (Web Components) que el shell carga en
tiempo de ejecución según `shell-facturacion/public/mfes.json`. Código compartido sin framework en `comun/`.

| App | Puerto | Carpeta | Etiqueta / ruta |
|---|---|---|---|
| shell | 4200 | `shell-facturacion/` | — |
| cuenta-usuario | 4201 | `micro-cuenta-usuario/` | `<micro-cuenta-usuario>`, ruta `/cuenta-usuario` |
| administracion-accesos | 4202 | `micro-administracion-accesos/` | `<micro-administracion-accesos>`, ruta `/administracion-accesos` |
| configuracion-empresa | 4203 | `micro-configuracion-empresa/` | `<micro-configuracion-empresa>`, ruta `/configuracion-empresa` |
| plantillas-correo | 4204 | `micro-plantillas-correo/` | `<micro-plantillas-correo>`, ruta `/plantillas-correo` |
| inventario | 4205 | `micro-inventario/` | `<micro-inventario>`, ruta `/inventario` |
| emision-comprobantes | 4206 | `micro-emision-comprobantes/` | `<micro-emision-comprobantes>`, ruta `/emision-comprobantes` |
| consulta-comprobantes | 4207 | `micro-consulta-comprobantes/` | `<micro-consulta-comprobantes>`, ruta `/consulta-comprobantes` |
| clientes | 4208 | `micro-clientes/` | `<micro-clientes>`, ruta `/clientes` |
| reportes | 4209 | `micro-reportes/` | `<micro-reportes>`, ruta `/reportes` |
| super-administracion | 4210 | `micro-super-administracion/` | `<micro-super-administracion>`, ruta `/super-administracion` |

## Comandos

```bash
npm run install:all          # (al clonar) comun + todas las apps con npm ci
npm start                    # shell + micros + API de ejemplo → http://localhost:4200
npm run lint                 # ESLint (incluye las reglas de capas) en todas las apps
npm test                     # pruebas con cobertura mínima 80 % en dominio y aplicación
npm run build                # compilación de producción
npm run auditar              # npm audit (vulnerabilidades altas o críticas)
node tools/mfe.mjs add <modulo>   # agrega micro-<modulo>
```

Cada micro también corre solo: `cd micro-<modulo> && npm run dev:solo`.

## Arquitectura de cada app

```
src/app/
  dominio/          modelos y reglas puras (sin Angular)            → pruebas unitarias
  aplicacion/       fachadas/servicios con signals + puertos        → pruebas con dobles en memoria
  infraestructura/  adaptadores (HTTP, navegador, puente)           → implementan los puertos
  presentacion/     un componente por carpeta (.ts y .html); los estilos van en una hoja general
  app.config.ts     raíz de composición: une puertos e implementaciones
```

ESLint falla si una capa importa otra que no debe. Detalle en el skill: `references/arquitectura.md`.

## Configuración y despliegue

- Desarrollo: `public/config.json` (y `mfes.json` en el shell).
- Contenedor: `docker build -f <app>/Dockerfile -t <app>:<version> .` desde esta carpeta. Al arrancar, los JSON se
  generan desde variables de entorno (lista y valores por defecto en `<app>/despliegue/05-valores-por-defecto.envsh`).
- Usuarios de la API de ejemplo: **admin / admin**, **demo / demo** (solo lectura) o **<modulo> / <modulo>**.
  Con tu API real: `"api": { "mock": false }` en `mfe.config.json` y `apiUrl` en la configuración.
