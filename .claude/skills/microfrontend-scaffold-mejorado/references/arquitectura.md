# Arquitectura, SOLID y los 15 factores

## Capas de cada app

```
presentacion ──► aplicacion ──► dominio
                     ▲
infraestructura ─────┘ (implementa los puertos de aplicacion)
app.config.ts: raíz de composición (une cada puerto con su implementación)
```

| Capa | Contiene | No puede importar | Se prueba con |
|---|---|---|---|
| `dominio/` | modelos, reglas puras (validar, calcular, ordenar, derivar colores) | Angular, rxjs, otras capas | pruebas unitarias directas |
| `aplicacion/` | fachadas y servicios con signals (casos de uso), puertos (`interface` + `InjectionToken`) | `infraestructura`, `presentacion`, `HttpClient` | `TestBed` + dobles en memoria de los puertos |
| `infraestructura/` | adaptadores `*-http.ts`, almacenamiento del navegador, puente con el shell, interceptores, telemetría | `presentacion` | pruebas de integración opcionales |
| `presentacion/` | componentes, uno por carpeta (contenedores y de presentación) | adaptadores `*-http`, `HttpClient` | pruebas de componente o punta a punta |

ESLint hace cumplir la tabla (`eslint.config.mjs`, regla `no-restricted-imports` por carpeta). Cobertura mínima 80 %
en `dominio` y `aplicacion` (`angular.json` → `test.options.coverageThresholds`).

## SOLID con ejemplos del código generado

| Principio | Dónde se ve | Cómo aplicarlo al crecer |
|---|---|---|
| **S** Responsabilidad única | Shell: `ServicioSesion` (caso de uso), `ClienteAutenticacionHttp` (HTTP), `AlmacenTokenNavegador` (sessionStorage), `resolverPermisos` (regla), `EstadoShell` (estado de pantalla). Micro: un interceptor por tema (token, trazas, errores). | Un componente solo presenta; si crece, se divide en contenedor + presentacionales. Una fachada por caso de uso o por pantalla. |
| **O** Abierto/cerrado | Permisos por rol en `config.json` (sin `if` por rol); menú en `menu.json`; módulos en `mfes.json`. | Variantes de un mismo flujo (p. ej. tipos de comprobante) como **estrategias** registradas con un `InjectionToken` múltiple (`multi: true`): agregar una no modifica las existentes. |
| **L** Sustitución de Liskov | `RepositorioRegistrosEnMemoria` y `RepositorioRegistrosHttp` cumplen el mismo contrato; las pruebas de la fachada pasan con cualquiera. | Un doble nuevo debe comportarse como el real (mismos errores: `crearErrorApi`), no solo devolver datos. |
| **I** Segregación de interfaces | Puertos pequeños: `RepositorioRegistros`, `Shell`, `AlmacenToken`, `FuenteMenu`. | Separar lectura y escritura (`LecturaComprobantes`, `EmisionComprobantes`) en vez de un `ApiService` gigante. |
| **D** Inversión de dependencias | Fachadas y servicios dependen de `InjectionToken`; `app.config.ts` decide la implementación. | Nunca `inject(HttpClient)` en un componente o una fachada. |

## Los 15 factores en el frontend

| Factor | Cómo se cumple |
|---|---|
| I Código base | Un repositorio; cada app (shell, micros) es un desplegable propio. |
| II Dependencias | `.npmrc` con `save-exact=true`, versiones exactas en `package.json`, `package-lock.json` versionado, `npm ci` en CI y en la imagen. |
| III Configuración | `config.json`/`mfes.json` en tiempo de ejecución; en el contenedor se generan desde variables de entorno. Sin URLs en el código ni en `environment.ts`. |
| IV Servicios de respaldo | La API, los micros y la telemetría son URLs de la configuración; cambiarlas no exige recompilar. |
| V Construir, liberar, ejecutar | Compilar una vez → imagen con etiqueta de versión → configuración del ambiente al arrancar. |
| VI Procesos sin estado | nginx sirve estáticos; la sesión vive en el navegador. |
| VII Asignación de puerto | El contenedor expone 8080 (sin root). |
| VIII Concurrencia | Réplicas horizontales sin afinidad de sesión. |
| IX Desechabilidad | Arranque en segundos, `/salud` para las sondas, cierre limpio de nginx. |
| X Paridad dev/prod | En local se puede correr la misma imagen; la API de ejemplo es solo para empezar: apunta pronto a tu backend real. |
| XI Logs | nginx escribe JSON por stdout con `traceparent`; el navegador envía errores a la telemetría. |
| XII Procesos de administración | Scripts de `tools/` (`mfe.mjs ejecutar …`). |
| XIII API primero | El micro habla con la API solo por puertos tipados; con OpenAPI disponible, genera los tipos y valida el contrato en CI. |
| XIV Telemetría | Grafana Faro (errores, Web Vitals) + `traceparent` en cada petición HTTP del micro. |
| XV Autenticación y autorización | Token solo en el shell, permisos en el menú y en los botones, validación siempre en la API, CSP y cabeceras de seguridad. |

## Checklist antes de dar por terminado un cambio

- [ ] La lógica nueva está en `dominio` o `aplicacion` y tiene pruebas `deberia…`.
- [ ] Ningún componente llama a la API ni usa `HttpClient`.
- [ ] Los textos de error que ve el usuario salen de `obtenerMensajeDeError`.
- [ ] Sin literales de negocio sueltos: constantes con nombre (`LONGITUD_MAXIMA_NOMBRE`, `PERMISO_ESCRITURA`).
- [ ] Sin datos personales en logs, telemetría ni mensajes de error.
- [ ] `npm run lint`, `npm test` y `npm run build` en verde.
