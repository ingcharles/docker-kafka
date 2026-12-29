# Frontend __PROJECT__ (Angular 22, shell + micros)

`shell-<nombre>` (sesión, menú, tema) y un micro por módulo (`micro-<modulo>`, Web Component). `comun/` (TypeScript sin
framework) y `ui/` (componentes comunes de Angular) los comparten. Generado y ampliado con el skill
`.claude/skills/microfrontend-scaffold-mejorado`; el plan y las pantallas están en
`documentacion/FRONTEND.md` (si existe). El código va en español, con verbo en infinitivo.

## Comandos
- Node `^24.15.0` (`nvm use 24.15.0`). `npm start` levanta shell y micros (http://localhost:4200); `npm run lint`, `npm test`
  y `npm run build` corren en `comun`, `ui` y cada app; deben quedar en verde antes de dar algo por terminado.
- Módulo nuevo: `node tools/mfe.mjs add <modulo>` (sin prefijo `micro-`). No se edita el shell.
- `lint`, `test` y `build` vuelven a copiar `ui/`, y con `npm start` en marcha la recompilación puede fallar: reinícialo después. Al detenerlo comprueba que no queden procesos `ng serve` en los puertos 42xx; si quedan, el siguiente arranque falla con «Port … is already in use» y el navegador sigue viendo archivos viejos (PDF, pantallas).

## Estructura (obligatoria)
- **Una carpeta por funcionalidad en cada capa**, nada suelto en la raíz de la capa: `presentacion/<componente>/`,
  `dominio/<concepto>/` (con su `.spec.ts` al lado), `aplicacion/<caso-de-uso>/`, `infraestructura/<adaptador>/`. Solo
  `aplicacion/puertos.ts` y `aplicacion/dobles-en-memoria.ts` quedan en la raíz de `aplicacion/`.
- Capas: `dominio` (puro) ← `aplicacion` (fachadas con signals y puertos) ← `presentacion`; `infraestructura` implementa los
  puertos. Solo `app.config.ts` une puertos con adaptadores. ESLint lo hace cumplir.
- Un componente = `.ts` + `.html` (con `templateUrl`). **Ningún componente lleva `.css`**: los estilos son generales. El shell
  usa `src/styles.css`; cada micro usa `src/estilos/general.css`, que importa el de `ui` y solo lo referencia el componente
  raíz (Shadow DOM). Las reglas propias de un micro se agregan a su `general.css`.
- Los `dobles-en-memoria` son solo para pruebas; en la app cada puerto lo implementa un adaptador HTTP.

## Listados y exportación (regla del proyecto)
- Todo listado y toda exportación usa `FachadaListadoPaginado` y `<ui-tabla-paginada>` de `ui/`; ninguna pantalla pagina,
  ordena ni arma un CSV por su cuenta. La API es la que corta, ordena y filtra (en base de datos) y responde siempre
  `{items, page, limit, total, totalPages}`; el total va en el cuerpo, nunca en cabeceras.
- No hay CSV en el servidor: exportar es pedir las páginas de 200 en 200 (`recorrerPaginas` de `comun`) y armar el archivo.
- `ui/` es la única fuente: cada app recibe una copia en `src/app/compartido/ui` (`npm run sincronizar-ui`, que corren solos
  `build`, `test`, `lint`, `start` y `dev:solo`). No se edita ni se versiona esa copia.

## Pantallas (regla del proyecto)
- Todo color de marca sale de `var(--brand)`; banner, menú y portada se ven bien en tema claro y oscuro.
- La portada y el menú lateral se arman con el menú que entrega la API (etiquetas, iconos y pantallas): no se escriben nombres de módulos en el código. El nombre del usuario en el banner abre su perfil.
- Un campo que apunta a un registro que ya existe (cliente, producto, comprobante) ofrece buscarlo y llena lo demás al elegirlo. Una búsqueda sin resultados lo dice; nunca se queda en silencio.
- Un listado con importes o cantidades lleva una fila de totales sobre todas las páginas; no se suman promedios ni valores repetidos entre filas.
- Un PDF se muestra con un visor común en `ui/` (ver, imprimir y descargar).

## Acciones, iconos y confirmaciones (regla del proyecto)
- Las acciones por fila se declaran como `AccionTabla` (`etiqueta`, `icono`, `ejecutar`) y las pinta `<ui-acciones-fila>`: en orden alfabético por su etiqueta, solo icono con la etiqueta como tooltip; hasta 2 a la vista y, con más, todas agrupadas en un solo botón de tres puntos con submenú. Nada de botones con texto dentro de una tabla.
- Iconos solo de `<ui-icono>` (catálogo en `ui/src/icono/iconos.ts`). Los del menú salen de `modulo.icono` y `opcion_menu.icono` en la base: el shell lee `GET /usuarios/me/menu?ruc=` (`rutaMenu` en `config.json`), muestra la empresa activa en la barra superior y entrega a los micros su token con `mfe:company-request`. El menú se administra en la pantalla "Menú y pantallas" del micro `administracion-accesos`.
- Nunca `confirm()` ni `alert()`: se usa `ServicioConfirmacion.confirmar({ mensaje, etiquetaConfirmar, peligro })` y se pone `<ui-confirmacion />` una vez en el `raiz.html` del micro. Los avisos de resultado van en los bloques `.exito` y `.alerta` de la pantalla.

## Controles y accesibilidad (regla del proyecto)
- En las pantallas se usan los componentes de `ui/` y no HTML plano: `<ui-boton>`, `<ui-campo-texto>`, `<ui-selector>`, `<ui-area-texto>`, `<ui-campo-archivo>`, `<ui-campo-contrasena>`, `<ui-tabla-paginada>`. Los campos son `ControlValueAccessor`: se usan con `formControlName` o `[formControl]`.
- Todo control lleva `id` y `aria-label` (la `etiqueta` del componente). La pantalla indica solo la parte propia (`identificador="usuarios-agregar"`) y el componente antepone la abreviatura de su tipo: `btn-` botón, `txt-` campo de texto, `txa-` área de texto, `fil-` campo de archivo, `sel-` selector, `pwd-` contraseña, `tbl-` tabla, `acf-` acciones de fila, `dlg-` diálogo, `frm-` formulario y `sec-` sección (estos dos se escriben a mano en la pantalla: `id="frm-usuarios-alta"`). Sin `identificador`, el componente genera uno único (`btn-3`).
- Un control nuevo en `ui/` sigue lo mismo: constante `PREFIJO_*` en `identificador/identificador.ts`, `id` con `armarIdentificador` y `aria-label` obligatorio.
- Un formulario con varios campos usa `class="formulario formulario-rejilla"` (de `ui`): filas de dos columnas iguales (6 y 6), una sola en pantallas angostas; lo que ocupa la fila entera (acciones, áreas de texto) va en `.acciones`, `ui-area-texto` o una clase `ancho-completo`. No se redefine la rejilla en un micro.
- Las opciones de un combo muestran un nombre legible (inicial en mayúscula, el resto en minúscula salvo siglas), nunca el código del servicio (`FACTURA`, `NOTA_CREDITO`): el código va en `valor` y el nombre en `texto`. **Lo que es catálogo vive en la base de datos** (tipos de comprobante, de identificación, formas de pago, tarifas...): se pide a `GET /catalogos/{catalogo}` con `ListaCatalogo` de `ui` (puerto + adaptador HTTP por micro) y nunca se escribe una lista ni un nombre a mano en el código. Si lo que necesitas no tiene tabla, primero se crea el catálogo en el backend. Los valores con lógica propia (p. ej. `TIPO_RUC`, `TIPO_CONSUMIDOR_FINAL` en `comun`) quedan como constantes solo para esa lógica.

## Seguridad y configuración
- El shell guarda el token; los micros lo piden por eventos `mfe:*`. Ocultar un botón no es seguridad: la API valida.
- Nada de URLs en el código: `public/config.json` (en el contenedor se genera desde variables de entorno).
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
