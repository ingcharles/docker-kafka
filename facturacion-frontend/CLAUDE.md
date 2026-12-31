# Frontend de facturación electrónica (Angular 22, shell + micros)

`shell-facturacion` (sesión, menú, tema) y cinco micros por área (`micro-administracion`, `micro-inventario`, `micro-ventas`, `micro-super-administracion`, `micro-operaciones`; Web Components) que agrupan los módulos del menú. `comun/` (TypeScript sin
framework) y `ui/` (componentes comunes de Angular) los comparten. Generado y ampliado con el skill
`.claude/skills/microfrontend-scaffold-mejorado`; las pantallas y el estado están en
`facturacion-electronica-ec/documentacion/FRONTEND.md`. El código va en español, con verbo en infinitivo.

## Comandos
- Node `^24.15.0` (`nvm use 24.15.0`). `npm start` levanta shell y micros (http://localhost:4200); `npm run lint`, `npm test`
  y `npm run build` corren en `comun`, `ui` y cada app; deben quedar en verde antes de dar algo por terminado.
- Micro nuevo: `node tools/mfe.mjs add <nombre>` (sin prefijo `micro-`). Un módulo nuevo del menú dentro de un micro existente es un corte `src/app/<modulo>/` más su nombre en `modulos` de `mfe.config.json` y de `mfes.json`; la base no guarda qué micro lo dibuja.
- Un micro nuevo no termina en el código: necesita su `Dockerfile` y `despliegue/`, la imagen en el CI (`.github/workflows` y `.gitlab-ci.yml`) y, en el repositorio `facturacion-despliegue`, `base/frontend/<micro>`, su host, `ORIGENES_MICROS`, `URL_MICRO_*`, ConfigMap e imagen en los tres overlays, `flujo-local.sh` y la descripción de Harbor.
- `lint`, `test` y `build` vuelven a copiar `ui/`, y con `npm start` en marcha la recompilación puede fallar: reinícialo después. Al detenerlo comprueba que no queden procesos `ng serve` en los puertos 42xx; si quedan, el siguiente arranque falla con «Port … is already in use» y el navegador sigue viendo archivos viejos (PDF, pantallas).

## Estructura (obligatoria)
- **Micros y módulos.** El menú, los módulos y los permisos están en la base (`modulo`, `opcion_menu`, `/usuarios/me/menu`) y no conocen a los micros: `mfes.json` del shell dice qué micro atiende cada módulo (`modulos`). La URL `/<modulo>/<pantalla>` abre ese micro con los atributos `modulo` y `path`. En un micro con varios módulos cada uno es un corte `src/app/<modulo>/{dominio,aplicacion,infraestructura,presentacion}` con su sección en la hoja `src/estilos/general.css` del micro, y `src/app/raiz` elige la raíz del módulo; los eventos `mfe:navigate` y `mfe:breadcrumb` usan el código del módulo, no el nombre del micro. Interceptores, manejador de errores y puente `mfe:*` salen de `ui` (`ui/src/nucleo`), no se copian.
- **Una carpeta por funcionalidad en cada capa**, nada suelto en la raíz de la capa: `presentacion/<componente>/`,
  `dominio/<concepto>/` (con su `.spec.ts` al lado), `aplicacion/<caso-de-uso>/`, `infraestructura/<adaptador>/`. Solo
  `aplicacion/puertos.ts`, `aplicacion/dobles-en-memoria.ts` y `aplicacion/interfaces/` quedan en la raíz de `aplicacion/`.
- **Types e interfaces en su propia carpeta.** Ningún archivo declara `interface` ni `type` de nivel superior (ni exportado ni local): cada una va en su propio archivo, `kebab-case` del nombre, dentro de `interfaces/` (las `interface`) o `tipos/` (los `type`) de la funcionalidad a la que pertenece: `dominio/cliente/interfaces/cliente.ts`, `dominio/cliente/tipos/estado-cliente.ts`, `presentacion/<componente>/interfaces/…`. Los puertos (`interface`) de la capa de aplicación van en `aplicacion/interfaces/` (junto a `puertos.ts` y `dobles-en-memoria.ts`, que quedan en la raíz de la capa); `puertos.ts` solo guarda los `InjectionToken`. El archivo con la lógica (`cliente.ts`) importa los tipos con `import type` y no los reexporta; quien necesita un tipo lo importa de su archivo. Las `interface` y `type` dentro de una función o los de un `.spec.ts` se pueden dejar donde están. ESLint (`no-restricted-syntax`) lo hace cumplir en shell y micros; `comun` y `ui` siguen la misma regla.
- Capas: `dominio` (puro) ← `aplicacion` (fachadas con signals y puertos) ← `presentacion`; `infraestructura` implementa los
  puertos. Solo `app.config.ts` une puertos con adaptadores. ESLint lo hace cumplir.
- Un componente = `.ts` + `.html` (con `templateUrl`). **Ningún componente lleva `.css`**: los estilos son generales. El shell
  usa `src/styles.css`. En `src/estilos/` hay una sola hoja, `general.css`, en `ui` y en cada micro: **no se crean más `.css`**, se agregan secciones
  (con su banda de título). La del micro importa la de `ui` y la referencian los componentes raíz (Shadow DOM); las reglas de un módulo van en su sección y con
  clases que no choquen con las de otro módulo del mismo micro.
- Los `dobles-en-memoria` son solo para pruebas; en la app cada puerto lo implementa un adaptador HTTP.

## Listados y exportación (regla del proyecto)
- Todo listado y toda exportación usa `FachadaListadoPaginado` y `<ui-tabla-paginada>` de `ui/`; ninguna pantalla pagina,
  ordena ni arma un CSV por su cuenta. La API es la que corta, ordena y filtra (en base de datos) y responde siempre
  `{items, page, limit, total, totalPages}`; el total va en el cuerpo, nunca en cabeceras.
- No hay CSV en el servidor: exportar es pedir las páginas de 200 en 200 (`recorrerPaginas` de `comun`) y armar el archivo.
- `ui/` es la única fuente: cada app recibe una copia en `src/app/compartido/ui` (`npm run sincronizar-ui`, que corren solos
  `build`, `test`, `lint`, `start` y `dev:solo`). No se edita ni se versiona esa copia.

## Pantallas (regla del proyecto)
- Todo color de marca sale de `var(--brand)` (cada empresa configura el suyo); banner, menú y portada se ven bien en tema claro y oscuro.
- La portada y el menú lateral se arman con el menú que entrega la API (etiquetas, iconos y pantallas): no se escriben nombres de módulos en el código. El nombre del usuario en el banner abre su perfil.
- Un campo que apunta a un registro que ya existe (cliente, producto, comprobante) ofrece buscarlo y llena lo demás al elegirlo. Una búsqueda sin resultados lo dice; nunca se queda en silencio.
- Un listado con importes o cantidades lleva una fila de totales sobre todas las páginas (`total` en la columna y `conTotales` en la fachada); no se suman promedios ni valores repetidos entre filas.
- Un PDF se muestra con `<ui-visor-pdf>` (ver, imprimir y descargar); no se abre con el visor del navegador.

## Acciones, iconos y confirmaciones (regla del proyecto)
- Las acciones por fila se declaran como `AccionTabla` (`etiqueta`, `icono`, `ejecutar`) y las pinta `<ui-acciones-fila>`: en orden alfabético por su etiqueta, solo icono con la etiqueta como tooltip; hasta 2 a la vista y, con más, todas agrupadas en un solo botón de tres puntos con submenú. Nada de botones con texto dentro de una tabla.
- Iconos solo de `<ui-icono>` (catálogo en `ui/src/icono/iconos.ts`). Los del menú salen de `modulo.icono` y `opcion_menu.icono` en la base: el shell lee `GET /usuarios/me/menu?ruc=` (`rutaMenu` en `config.json`), muestra la empresa activa en la barra superior y entrega a los micros su token con `mfe:company-request`. El menú se administra en la pantalla "Menú y pantallas" del micro `super-administracion`.
- Altas y filas de una lista (formas de pago, datos adicionales, motivos, bodegas, usuarios...): una tabla con lo ya agregado y un botón «Agregar …» que abre los campos en `<ui-dialogo-formulario>`; editar y quitar son acciones de la fila. No se dejan filas con campos sueltos ni formularios que aparecen y desaparecen en la página.
- Nunca `confirm()` ni `alert()`: se usa `ServicioConfirmacion.confirmar({ mensaje, etiquetaConfirmar, peligro })` y se pone `<ui-confirmacion />` una vez en el `raiz.html` del micro. Los avisos de resultado y los errores de la pantalla se pintan con `<ui-avisos [aviso] [errores]>`; cualquier otro mensaje destacado usa `<ui-alerta tipo>`, nunca un `<p>` con clases propias (dentro de un diálogo sí va su propio error).
- Nivel según lo que pasó: `error` = algo falló (no se guardó, no se cargó); `advertencia` = nada falló, pero falta algo o hay que actuar; `informacion` = condición que no hay que corregir (rol de solo lectura); `exito` = la acción se completó.

## Validación de formularios (regla del proyecto)
- Los formularios son reactivos (`FormGroup`/`FormControl`) con los validadores de `ui`: `obligatorio(mensaje)`, `obligatorioSi(condicion, mensaje)` y `conFormato(patron, mensaje)` (más los de `@angular/forms` y los del dominio). El mensaje sale del validador, no de la pantalla.
- Un `<form [formGroup]>` lleva `uiValidar` y `(uiEnviar)` en vez de `(ngSubmit)`: al enviar con campos inválidos la directiva los marca como tocados, los componentes de `ui` pintan borde rojo y mensaje, y `uiEnviar` no se emite. No se valida a mano ni se pinta de rojo en la pantalla. Los filtros de un listado no usan `uiValidar`.
- El backend vuelve a validar siempre; la validación del frontend es ayuda para el usuario.

## Controles y accesibilidad (regla del proyecto)
- En las pantallas se usan los componentes de `ui/` y no HTML plano: `<ui-boton>`, `<ui-campo-texto>`, `<ui-selector>` (`<ui-selector-paginado>` si las opciones llegan por páginas: empresas y otras listas que crecen), `<ui-area-texto>`, `<ui-campo-archivo>`, `<ui-campo-contrasena>`, `<ui-tabla-paginada>`. Los campos son `ControlValueAccessor`: se usan con `formControlName` o `[formControl]`.
- Todo control lleva `id` y `aria-label` (la `etiqueta` del componente). La pantalla indica solo la parte propia (`identificador="usuarios-agregar"`) y el componente antepone la abreviatura de su tipo: `btn-` botón, `txt-` campo de texto, `txa-` área de texto, `fil-` campo de archivo, `sel-` selector, `pwd-` contraseña, `tbl-` tabla, `acf-` acciones de fila, `dlg-` diálogo, `frm-` formulario y `sec-` sección (estos dos se escriben a mano en la pantalla: `id="frm-usuarios-alta"`). Sin `identificador`, el componente genera uno único (`btn-3`).
- Un control nuevo en `ui/` sigue lo mismo: constante `PREFIJO_*` en `identificador/identificador.ts`, `id` con `armarIdentificador` y `aria-label` obligatorio.
- Un formulario con varios campos usa `class="formulario formulario-rejilla"` (de `ui`): una rejilla de **12 columnas**. Cada campo `ui-*` (`ui-campo-texto`, `ui-selector`, `ui-campo-archivo`, `ui-area-texto`, `ui-campo-contrasena`) acepta `columnas="1"…"12"`; sin ella ocupa 6 (dos por fila). `columnas-1`, `columnas-3` y `columnas-4` en el `<form>` cambian ese ancho por defecto (12, 4 y 3). Lo que ocupa la fila entera (acciones, áreas de texto, avisos) va en `.acciones`, `ui-area-texto` o una clase `ancho-completo`. En pantallas de menos de 600 px todo pasa a una sola columna. Cada campo reserva siempre una línea para su mensaje de error (`--alto-mensaje`), así un campo inválido no sube respecto a los de su fila. No se redefine la rejilla en un micro.
- **Estilos responsivos (regla del proyecto):** toda pantalla debe verse bien desde un teléfono hasta un monitor ancho, sin desplazamiento horizontal de la página. Los estilos son propios (sin Bootstrap ni otra librería): `ui/src/estilos/general.css` es la única hoja común y cada micro agrega solo la suya, con una sección por módulo. Reglas: nada de anchos fijos en `px` (usar `rem`, `%`, `min()`/`minmax(0, 1fr)`); las columnas de una rejilla llevan `minmax(0, 1fr)` para que un texto largo no las ensanche; cada pantalla con varias columnas define cómo se apila en pantallas angostas (`@media (max-width: 599.98px)`; el shell cambia a menú lateral desplegable por debajo de 840 px); las tablas se desplazan dentro de su `.contenedor`, no la página; un `select` con una opción larga se recorta con puntos suspensivos dentro de su contenedor; en pantallas táctiles (`pointer: coarse`) los controles miden al menos 2,75 rem de alto y en pantallas angostas los campos usan 16 px para que iOS no acerque la página al enfocarlos.
- Las opciones de un combo muestran un nombre legible (inicial en mayúscula, el resto en minúscula salvo siglas), nunca el código del servicio (`FACTURA`, `NOTA_CREDITO`): el código va en `valor` y el nombre en `texto`. **Lo que es catálogo vive en la base de datos** (tipos de comprobante, de identificación, formas de pago, tarifas...): se pide a `GET /catalogos/{catalogo}` con `ListaCatalogo` de `ui` (puerto + adaptador HTTP por micro) y nunca se escribe una lista ni un nombre a mano en el código. Si lo que necesitas no tiene tabla, primero se crea el catálogo en el backend. Los valores con lógica propia (p. ej. `TIPO_RUC`, `TIPO_CONSUMIDOR_FINAL` en `comun`) quedan como constantes solo para esa lógica.

## Seguridad y configuración
- El shell guarda el token; los micros lo piden por eventos `mfe:*`. Ocultar un botón no es seguridad: la API valida.
- Nada de URLs en el código: `public/config.json` (en el contenedor se genera desde variables de entorno).
- Una clave nueva en `public/config.json` o un módulo nuevo en `mfes.json` van también en la plantilla de `despliegue/` (`*.json.template`), en `05-valores-por-defecto.envsh` y en el ConfigMap del despliegue; si no, funciona en local y falla en el contenedor. En el `.envsh` no se usa `${VAR:-{}}`: agrega una llave de más.
- Todo error visible pasa por `obtenerMensajeDeError` (texto del catálogo y su código).
- Versiones exactas (`.npmrc` con `save-exact=true`) y `package-lock.json` versionado.

## SOLID (se aplica y lo hace cumplir ESLint por capas)
- **S**: una responsabilidad por archivo y por carpeta (caso de uso, adaptador HTTP, almacenamiento del navegador, regla de dominio y estado de pantalla van separados).
- **O**: lo que varía se configura, no se programa con `if`: permisos por rol en `config.json` (`permisosPorRol`), menú y permisos en la base de datos (`/usuarios/me/menu`; `menu.json` solo sin `rutaMenu`), código de cada micro en `mfes.json`. Variantes de un flujo (tipos de comprobante) son estrategias registradas.
- **L**: cada puerto tiene un adaptador HTTP y un doble en memoria con el mismo contrato (mismos errores); las pruebas pasan con cualquiera.
- **I**: puertos pequeños (lectura y escritura separadas); nada de un `ApiService` gigante.
- **D**: fachadas y servicios dependen de `InjectionToken`; solo `app.config.ts` elige la implementación. Nunca `inject(HttpClient)` en un componente ni en una fachada.

## 15 factores en el frontend
Detalle en `.claude/skills/microfrontend-scaffold-mejorado/references/arquitectura.md`. Resumen:
- **Dependencias**: versiones exactas, `package-lock.json` versionado, `npm ci` en CI y en la imagen.
- **Configuración**: `config.json`/`mfes.json` en tiempo de ejecución, generados desde variables de entorno en el contenedor; una sola imagen para todos los ambientes.
- **Construir, liberar, ejecutar**: se compila una vez, se etiqueta la imagen y la configuración se aplica al arrancar.
- **Sin estado, concurrencia, desechabilidad**: nginx sirve estáticos (puerto 8080, sin root, `/salud`); la sesión vive en el navegador; réplicas sin afinidad.
- **Logs**: nginx escribe JSON por stdout con `traceparent`; los errores del navegador van a la telemetría.
- **API primero**: los micros hablan con la API solo por puertos tipados; el contrato es el OpenAPI de cada servicio.
- **Telemetría**: Grafana Faro (errores, Web Vitals) sin datos personales, y `traceparent` en cada petición.
- **Autenticación y autorización**: token solo en el shell, permisos en menú y botones, validación siempre en la API, CSP y cabeceras de seguridad.

## Checklist antes de dar algo por terminado
- Lógica nueva en `dominio`/`aplicacion` con pruebas `deberia…`; ningún componente llama a la API.
- Errores visibles vía `obtenerMensajeDeError`; sin literales de negocio sueltos (constantes con nombre).
- Sin datos personales en logs, telemetría ni mensajes de error.
- `npm run lint`, `npm test` y `npm run build` en verde.
