# Frontend de facturación electrónica

Shell Angular 22 que carga micros (Web Components) con Native Federation. Código en `facturacion-frontend/`; las reglas de
desarrollo están en `facturacion-frontend/CLAUDE.md` y el generador en `.claude/skills/microfrontend-scaffold-mejorado`.
Este documento describe lo que existe, cómo se conecta con el backend y lo que falta.

## 1. Componentes del repositorio

| Carpeta | Qué es |
|---|---|
| `shell-facturacion/` (4200) | Sesión, menú, empresa activa, tema, migas, carga de los micros y entrega de credenciales |
| `micro-administracion/` (4201), `micro-inventario/` (4205), `micro-ventas/` (4206), `micro-super-administracion/` (4210), `micro-operaciones/` (4211) | Un micro por área de negocio, desplegable por separado; cada uno atiende los módulos del menú que declara `mfes.json` |
| `comun/` | TypeScript sin framework: errores de API, `traceparent`, permisos, paginación, formato Ecuador (USD, fechas), validación de identificación, catálogos |
| `ui/` | Componentes Angular comunes, validación de formularios y núcleo de los micros (interceptores, manejador de errores, puente `mfe:*`); cada app recibe una copia en `src/app/compartido/ui` (`npm run sincronizar-ui`, que no se versiona) |
| `tools/` | `mfe.mjs` (agregar micro, ejecutar scripts en todas las apps) y `dev.mjs` (levanta todo) |

Versiones exactas (`.npmrc` con `save-exact=true`), `package-lock.json` versionado, Node `^24.15.0`.
Comandos: `npm run install:all`, `npm start`, `npm run lint`, `npm test` (cobertura mínima 80 % en `dominio` y `aplicacion`),
`npm run build`, `npm run auditar`, `node tools/mfe.mjs add <modulo>`.

## 2. Micros

Hay cinco micros que agrupan doce módulos del menú (`modulo.codigo` en la base). **Qué micro dibuja cada módulo está solo en `mfes.json` del shell** (`modulos`); la base de datos (`modulo`, `opcion_menu`, permisos) no guarda ningún micro, así que mover una pantalla de un micro a otro no toca la base ni los permisos de nadie. El menú y los permisos salen siempre de `GET /usuarios/me/menu`: un módulo que ningún micro declara no se muestra.

| Micro (puerto) | Módulos del menú que atiende |
|---|---|
| `administracion` (4201) | `configuracion-empresa`, `plantillas-correo`, `administracion-accesos`, `cuenta-usuario` |
| `inventario` (4205) | `inventario` |
| `ventas` (4206) | `clientes`, `emision-comprobantes`, `consulta-comprobantes`, `reportes-ventas`, `reportes-tributarios`, `reportes-inventario` |
| `super-administracion` (4210) | `super-administracion` |
| `operaciones` (4211) | `operaciones`: sagas de emisión y correos fallidos de la empresa activa |

**Micro `operaciones`** (módulo `operaciones`, migración V34 de identidad con sus permisos `operaciones:access|read|write`; los roles LECTURA tienen `access` y `read`, OPERADOR y ADMIN los tres). Trabaja con la empresa activa (token de empresa), porque las sagas son de cada empresa y por eso no caben en `super-administracion`. Tiene tres pantallas, cada una con su fachada, su puerto y su adaptador HTTP contra el orquestador (`/sagas/api/v1`):
- **Sagas de emisión** (`sagas`): listado paginado con filtros que aplica la API (estado, rango de fechas de creación, clave de acceso); el estado se muestra con el nombre del catálogo `estado_saga`.
- **Detalle de una saga** (`sagas/<comprobanteId>`): datos, línea de tiempo de los pasos y **Reintentar** (con confirmación) cuando la saga quedó en un estado en proceso; el botón exige `operaciones:write` y el orquestador vuelve a validar `@PermisoDeModulo("operaciones")` en `POST /{id}/retry`.
- **Correos fallidos** (`correos-fallidos`): las sagas con el correo fallido y el reenvío en masa (1 a 500 por vez, con confirmación porque envía correos reales); también exige `operaciones:write`.

En un micro con varios módulos cada módulo es un corte `src/app/<modulo>/` con sus cuatro capas, y `src/app/raiz` elige la raíz del módulo según el atributo `modulo` que le pasa el shell. Lo que sigue se organiza por módulo (la ruta es `/<modulo>/<pantalla>`).

| Módulo (ruta) | Pantallas | Servicios que usa (clave de `config.json`) | Permisos |
|---|---|---|---|
| `cuenta-usuario` (`/cuenta-usuario`) | Mis empresas (con razón social; salir de una), API-keys (crear, valor visible una vez, revocar), Mi perfil (datos y contraseña). Mis empresas y API-keys solo aparecen en el menú a quien pertenece a alguna empresa (`opcion_menu.requiere_empresa`) | identidad (`apiIdentidadUrl`) | `cuenta-usuario:read/write` |
| `administracion-accesos` (`/administracion-accesos`) | Usuarios y permisos (agregar con su alcance, rol, alcance por establecimiento y punto, excepciones CONCEDER/DENEGAR) | identidad (`apiIdentidadUrl`), firma-electronica (`apiEmpresasUrl`) | `administracion-accesos:read/write` |
| `configuracion-empresa` (`/configuracion-empresa`) | Datos de la empresa (incluye agente de retención y régimen RIMPE), Establecimientos y puntos de emisión, Certificado `.p12` y logo (hasta 200 KB; del logo guardado se muestran su tipo y tamaño, que llegan con la empresa (`tieneLogo`, `logoTipo`, `logoTamano`), sin descargarlo), color de la empresa; Mi plan (planes vigentes, comprobantes usados y disponibles; solo consulta) | firma-electronica (`apiEmpresasUrl`), comprobantes (`apiCatalogosUrl`) | `configuracion-empresa:read/write` |
| `plantillas-correo` (`/plantillas-correo`) | Plantillas por tipo de comprobante (más la genérica), variables, vista previa, historial, restaurar la de por defecto | notificacion (`apiNotificacionesUrl`), comprobantes (`apiCatalogosUrl`) | `plantillas-correo:*` |
| `inventario` (`/inventario`) | Ítems y kárdex (alta con bodega de la existencia inicial, edición, existencias por bodega, entradas, ajustes y traspasos entre bodegas, filtro por bodega, tipo y fechas), Categorías, Bodegas | inventario (`apiUrl`), comprobantes (`apiCatalogosUrl`) | `inventario:read/write` |
| `emision-comprobantes` (`/emision-comprobantes`) | Nueva guía de remisión (`/emision-comprobantes/guia-remision`): el transporte (transportista con su identificación, placa —`ZZZ9999` si no usa vehículo—, dirección de partida y fechas; el traslado empieza hoy porque el SRI toma esa fecha como la de emisión y la compara con la clave de acceso) y uno o más destinatarios, cada uno con su motivo de traslado, correo, ruta, establecimiento de destino, documento aduanero, el comprobante que sustenta el traslado (opcional; si se empieza a llenar se exige tipo y número) y los bienes que se le llevan (código, descripción y cantidad: sin precios ni impuestos). Sin comprador ni totales en dinero. Nueva retención (`/emision-comprobantes/retencion`): el sujeto retenido (nunca consumidor final), el período fiscal `mm/aaaa` y uno o más documentos sustento, cada uno con sus impuestos (tarifa del catálogo) y sus retenciones. El valor retenido es base × porcentaje a centavos, como lo exige el servidor; con un código del catálogo (renta, IVA, ISD) el porcentaje es el del código; si el código admite un rango de porcentajes (el SRI publica varios) el usuario escribe uno dentro del rango, y un impuesto sin códigos cargados lleva el código y el porcentaje que escribe el usuario. La base se sugiere según el impuesto (renta: subtotal; IVA: IVA del documento; ISD: total). Pagos del documento sustento: la API asume «sin utilización del sistema financiero». Nueva liquidación de compra (`/emision-comprobantes/liquidacion-compra`): la forma de la factura con el proveedor (siempre identificado, nunca consumidor final) en lugar del comprador. Nueva nota de débito (`/emision-comprobantes/nota-debito`): el mismo emisor, comprador y factura de referencia, con motivos de cobro (razón y valor) en lugar de líneas y un IVA calculado sobre su suma; la API asume una forma de pago por el total. Nueva nota de crédito (`/emision-comprobantes/nota-credito`): reutiliza el emisor, el comprador y el detalle de la factura (su fachada extiende la de la factura) y agrega la factura que corrige (número `001-001-000000123`, fecha y motivo; el backend la comprueba contra la factura si la emitió este sistema), sin pagos. Nueva factura: comprador buscado entre los clientes, líneas con cálculo idéntico al backend, pagos que cuadran al centavo, campos adicionales, leyendas de agente de retención y RIMPE, `Idempotency-Key`. Las líneas del detalle, los bienes de la guía y los impuestos y retenciones de cada documento sustento se ven en una tabla; se agregan y cambian en un diálogo (cancelar deja la fila como estaba) | comprobantes (`apiUrl`), firma-electronica (`apiEmpresasUrl`), inventario (`apiInventarioUrl`) | `emision-comprobantes:write` |
| `consulta-comprobantes` (`/consulta-comprobantes`) | Listado con filtros en la API, detalle con línea de tiempo (saga, envío al SRI, correo), descarga de RIDE y XML, reenviar correo, reenviar en masa los correos fallidos de la empresa (hasta 100 por vez, con confirmación: son correos reales), reintentar la saga, reabrir la consulta al SRI, registrar la anulación (ADMIN; muestra hasta qué día se puede, pide la aceptación del receptor cuando se exige y no la ofrece a consumidor final) | comprobantes (`apiUrl`), orquestador (`apiSagasUrl`), sri-conector (`apiSriUrl`), notificacion (`apiNotificacionesUrl`) | `consulta-comprobantes:read/write` |
| `clientes` (`/clientes`) | Listado con filtros, alta, edición (la identificación no cambia), activar o desactivar | comprobantes (`apiUrl`) | `clientes:read/write` |
| `reportes-ventas`, `reportes-tributarios`, `reportes-inventario` (`/<módulo>/<reporte>`) | Tres módulos con permiso propio (`<módulo>:read`) que dibuja el mismo corte `reportes`: la ruta es el id del reporte y no hay combo para elegirlo (el menú lo elige; la valoración muestra el valor total del inventario bajo la tabla). Cada reporte es una definición en `dominio/catalogo-reportes` (ruta, columnas, filtros) | comprobantes (`apiUrl`), inventario (`apiInventarioUrl`) | `reportes-ventas:read`, `reportes-tributarios:read`, `reportes-inventario:read` |
| `reportes-ventas` (`/reportes-ventas/tablero`) | Tablero de decisiones (primera opción de Reportes): venta neta, comprobantes autorizados, pendientes, rechazados y anulados, comprobantes por revisar, venta neta por día (por mes si el rango pasa de 62 días), 5 clientes y 5 productos que más suman y formas de pago, con acceso a cada reporte. Abre con lo que va del mes | comprobantes (`apiUrl`) | `reportes-ventas:read` |
| `super-administracion` (`/super-administracion`) | Solo para el super administrador de la plataforma: Empresas (lista de todas las registradas, `GET /empresas/registradas`; edición de razón social, nombre comercial, dirección, ambiente, contabilidad y estado, `PUT /empresas/registradas/{id}`; y alta: RUC, razón social, dirección y ambiente; `POST /empresas` exige el token de plataforma y quien la crea queda como su ADMIN), Catálogos del SRI (una carpeta del menú con una pantalla por catálogo, cuya ruta es el nombre del catálogo; ver sus filas, registrar, cambiar y dar de baja o reactivar; el formulario sale de `GET /catalogos/{catalogo}/columnas`, que se pide una vez por catálogo y a la vez que las filas), Roles y permisos (qué permisos da cada rol) y Menú y pantallas (CRUD de módulos y del árbol de opciones: carpetas y pantallas, con padre e icono; `/accesos/opciones-menu`); Suscripciones y pagos (empresa que factura los planes, contratar un plan para toda la empresa o para uno de sus establecimientos activos, registrar pagos y anular; `/suscripciones` en comprobantes). Al elegir en «Nueva suscripción» a la empresa que factura los planes, la pantalla advierte que sus comprobantes descontarán cupo y deja continuar. Los planes son un catálogo más. Los combos de empresa de «Suscripciones y pagos» (incluido el filtro) cargan de diez en diez | identidad (`apiUrl`), comprobantes (`apiCatalogosUrl`), firma-electronica (`apiEmpresasUrl`) | `super-administracion:read/write` |

Reportes: comprobantes (`ventas`, `ventas-netas`, `ventas-por-cliente`, `ventas-por-item`, `ventas-por-forma-pago`, `ventas-por-establecimiento`, `impuestos`, `retenciones`, `observados`) e inventario (`valoracion`, `movimientos`, `salidas`). Rango máximo de 366 días.

## 3. Shell

- **Sesión.** `POST /usuarios/login` devuelve el token de sesión, que vive solo en el shell. El perfil sale de `GET /usuarios/me` y las empresas (con rol y razón social) de `GET /usuarios/me/empresas`. Si el login responde con un desafío (segundo factor), la pantalla `segundo-factor` configura la aplicación de autenticación la primera vez (QR y códigos de recuperación) o pide el código.
- **Empresa activa.** Selector `<ui-selector>` en la barra superior («razón social (RUC)»), con los mismos estilos de los selectores de los micros. Al cambiarla el shell recalcula el menú y los permisos con el rol del usuario en esa empresa y vuelve a montar el micro abierto.
- **Token de empresa.** `POST /usuarios/me/empresas/{ruc}/token` devuelve un JWT de 30 minutos con `ruc`, `rol`, `establecimiento`, `puntoEmision` y `perms`. El shell lo guarda en memoria, lo renueva antes de vencer y comparte una sola petición entre llamadas simultáneas de la misma empresa; la petición en curso de otra empresa nunca se reutiliza, y si la empresa activa cambia mientras se pide, se entrega el token de la actual.
- **Menú.** `GET /usuarios/me/menu?ruc=` entrega un árbol recursivo `opciones` (carpetas que contienen carpetas o pantallas, con icono) según los permisos efectivos; el menú lateral lo dibuja un componente que se llama a sí mismo; `menu.json` solo se usa si no hay `rutaMenu` (y solo en los micros de un módulo, `inventario` y `super-administracion`).
- **Perfil.** El nombre del usuario en el banner abre `/cuenta-usuario/perfil`.
- **Menú de usuario.** Perfil, tamaño de texto, tema y «Salir» van en línea en la barra desde 840 px; por debajo, dentro de un menú que abre el avatar (`MenuUsuario`), con el valor actual de cada ajuste. Se cierra al tocar fuera o con `Esc`.
- **Logo.** Si la empresa activa tiene logo, el banner lo muestra en lugar de la «F», sobre una placa blanca; llega con el color en `GET /empresas/api/v1/apariencia/{ruc}` y se actualiza al subirlo o borrarlo (`mfe:appearance-changed`).
- **Tamaños de pantalla.** Cortes de Material 3 por ancho de ventana, iguales en todos los CSS: compacto < 600 px, mediano 600–839, expandido 840–1199 (desde aquí el menú lateral queda fijo), grande ≥ 1200 y extra ≥ 1600; el mínimo admitido es 320 px.
- **Selector de empresa.** Las empresas del usuario llegan de diez en diez (`GET /usuarios/me/empresas?page=&limit=10`): el componente `ui-selector-paginado` pide la página siguiente al llegar al final de su lista o con «Cargar más». Sirve para cualquier lista larga.
- **Portada.** Muestra la empresa activa y una tarjeta por módulo permitido (icono del menú y hasta cuatro accesos directos a sus pantallas); el menú lateral empieza con «Inicio».
- **Contrato con los micros** (eventos del navegador `mfe:*`): `mfe:company-request` (credencial de la empresa activa), `mfe:company-changed` (el shell lo emite al elegir otra empresa; `FachadaListadoPaginado` vuelve a pedir su listado), `mfe:company-created { ruc }` (un micro dio de alta una empresa: el shell relee las empresas del usuario y la deja activa), `mfe:permissions-request`, `mfe:navigate`, `mfe:breadcrumb`, `mfe:unauthorized` (cierra la sesión) y `mfe:error` (telemetría). Detalle en `.claude/skills/microfrontend-scaffold-mejorado/references/contrato.md`.
- **Configuración del shell** (`public/config.json`): `apiUrl` (identidad), `rutaLogin`, `rutaPerfil`, `rutaMenu`, `rutaTokenEmpresa`, `pantallaInicial`, `camposLogin`, `permisosPorRol`, `colorMarca`, `telemetria`. Los micros disponibles están en `public/mfes.json` (etiqueta, `modulos` que atiende y URL del `remoteEntry.json`); el shell abre `/<modulo>/<pantalla>` con el micro que declara ese módulo y le pasa los atributos `modulo` y `path`.
- **Tamaño de texto.** El botón «Aa» de la barra superior alterna normal, mediano y pequeño (`data-tamano` en `html`, guardado en el navegador): como los micros comparten la raíz, todos los `rem` escalan.
- **Color de la empresa.** `empresa.color1` (primario, también el del número del RIDE) y `empresa.color2` (acento), `#RRGGBB`, editables solo por ADMIN. El shell deriva `--brand-soft`, `--brand-contrast` y el tono del tema oscuro; sin empresa se usa una paleta neutra.

## 4. Permisos por rol

`permisosPorRol` (configuración del shell) se usa solo cuando la API no envía permisos; el menú y el token web traen los efectivos (rol más excepciones). Cada permiso `<modulo>:*` incluye `<modulo>:access`. Los roles, sus permisos y su nombre para mostrar (`identidad.rol.nombre`) están en la base y se ajustan desde la pantalla de roles de `super-administracion`; esta tabla es lo que siembran las migraciones.

**Roles**

| Rol | Nombre | Se asigna a una empresa | Para qué sirve |
|---|---|:-:|---|
| `LECTURA` | Solo lectura | ✔ | Consulta comprobantes, inventario, clientes, reportes y operaciones; no cambia nada |
| `OPERADOR` | Operador | ✔ | Emite comprobantes y maneja inventario y clientes; reintenta sagas y reenvía correos |
| `ADMIN` | Administrador | ✔ | Todo lo de la empresa, incluida la gestión de usuarios, roles por persona, api-keys y plantillas de correo |
| `USUARIO` | Usuario | | Base de toda cuenta autenticada: solo su propia cuenta (`cuenta-usuario`); se suma sola al rol de la empresa |
| `SUPER_ADMIN` | Super administrador | | Administra la plataforma (catálogos del SRI, roles y permisos, menú); no se asigna a una empresa |

**Permisos de cada rol** (✔ = `access` y `read`; W = además `write`)

| Módulo del menú | LECTURA | OPERADOR | ADMIN | USUARIO | SUPER_ADMIN |
|---|:-:|:-:|:-:|:-:|:-:|
| `consulta-comprobantes` | ✔ | W | W | | |
| `emision-comprobantes` | | W | W | | |
| `inventario` | ✔ | W | W | | |
| `clientes` | ✔ | W | W | | |
| `reportes-ventas`, `reportes-tributarios`, `reportes-inventario` | ✔ | ✔ | ✔ | | |
| `operaciones` (sagas y correos fallidos) | ✔ | W | W | | |
| `configuracion-empresa` | ✔ | ✔ | W | | |
| `plantillas-correo` | | | W | | |
| `administracion-accesos` | | | W | | |
| `cuenta-usuario` | | | | W | |
| `super-administracion` | | | | | W |

`super-administracion:*` no es de ningún rol de empresa: lo da el rol de sistema `SUPER_ADMIN`, que identidad suma al menú de las cuentas con el rol `SUPER_ADMIN` en `identidad.usuario_rol_plataforma` (se otorga con `scripts/rol-plataforma.sh otorgar <correo>`). Las llamadas que cambian catálogos del SRI llevan además el token de plataforma (`POST /usuarios/me/token-plataforma`, sin ruc ni rol; el micro lo pide con su token de sesión y lo renueva antes de vencer). Leer los catálogos también usa el token de plataforma: no pertenecen a una empresa, así que la pantalla no pide tener una elegida (el resto de los micros los leen con el token de la empresa activa).

**Excepciones por persona:** `ADMIN` puede, en la pantalla de usuarios de la empresa, **otorgar** o **denegar** un permiso suelto a una persona (`usuario_empresa_rol_permiso`, efecto `PERMITIR` o `DENEGAR`). El permiso efectivo es el del rol más las excepciones, y una denegación gana sobre el rol.

El backend vuelve a validar siempre: los servicios exigen `<modulo>:write` al escribir con un token web (403 `GEN-403-007`) y el rol para las operaciones de gestión. Una api-key no lleva `perms` y se rige por su rol.

## 5. Arquitectura de cada app

```
src/app/                     (en un micro con varios módulos, esto mismo dentro de src/app/<modulo>/)
  dominio/<concepto>/        modelos y reglas puras, sin Angular (con su .spec.ts); sus interface y type en interfaces/ y tipos/ de la misma carpeta
  aplicacion/<caso-de-uso>/  fachadas con signals; puertos como InjectionToken (puertos.ts, con las interface de los puertos en aplicacion/interfaces/) y dobles en memoria (dobles-en-memoria.ts)
  infraestructura/<adaptador>/  adaptadores HTTP y el puente con el shell; los interceptores (token, 401, error del catálogo, traceparent) y el manejador de errores son comunes y salen de `ui`
  presentacion/<componente>/ un componente = .ts + .html; sin .css (una sola hoja por micro, src/estilos/general.css, con una sección por módulo)
  app.config.ts              único lugar donde un puerto se une a su adaptador
```

ESLint hace cumplir las capas y que ninguna `interface` ni `type` de nivel superior quede fuera de una carpeta `interfaces/` o `tipos/` (un archivo por declaración). Cada puerto tiene un adaptador HTTP y un doble en memoria con el mismo contrato. Todo error visible pasa por `obtenerMensajeDeError` (texto del catálogo y código).

## 6. Librerías compartidas

- **`comun`:** `ErrorApi`/`obtenerMensajeDeError`, `traceparent`, permisos, `Pagina<T>` y `recorrerPaginas`/`armarPaginaEnMemoria`, dinero USD y fechas en `America/Guayaquil`, `validarIdentificacion` (RUC, cédula con dígito verificador, pasaporte, consumidor final), fortaleza de contraseña, `convertirAElementosCatalogo`/`obtenerTextoCatalogo`.
- **`ui`:** `ui-boton`, `ui-campo-texto`, `ui-area-texto`, `ui-campo-archivo`, `ui-campo-contrasena`, `ui-selector`, `ui-tabla-paginada` con `FachadaListadoPaginado`, `ui-acciones-fila`, `ui-icono`, `ui-confirmacion` + `ServicioConfirmacion`, `descargarArchivo`, `ListaCatalogo`. Todo control lleva `id` y `aria-label` (prefijos `btn-`, `txt-`, `sel-`, …). Los formularios de varios campos usan `.formulario-rejilla`: rejilla de 12 columnas; cada campo acepta `columnas` (1 a 12, por defecto 6) y el formulario puede cambiar el ancho por defecto con `columnas-1`, `columnas-3` o `columnas-4`. En pantallas de menos de 600 px todo pasa a una columna. Los estilos son propios (`ui/src/estilos/general.css`, la única hoja común, organizada en secciones numeradas; la importan los micros y el shell; sin librería de CSS), con anchos relativos, columnas `minmax(0, 1fr)`, tablas que se desplazan dentro de su contenedor, listas desplegables que recortan opciones largas y controles de alto cómodo en pantallas táctiles. **Validación de formularios** (`ui/src/validacion`): `obligatorio`, `obligatorioSi` y `conFormato` son validadores de `@angular/forms` con el mensaje en la propia señal de error; los componentes de campo muestran el borde rojo y el mensaje cuando el control es inválido y fue tocado o se intentó enviar; la directiva `uiValidar` de un `<form [formGroup]>` marca todos los campos y no emite `uiEnviar` hasta que el formulario sea válido. **Núcleo de los micros** (`ui/src/nucleo`): `crearInterceptorAutenticacion` (token de la sesión o de la empresa, fijo o elegido por URL), `interceptorTrazas`, `interceptorErrores`, `ManejadorErrores` y el puente de eventos `mfe:*`.

**Componentes y patrones de `ui`:**
- **`ui-visor-pdf`:** visor de PDF con PDF.js (sin hilo aparte, empaquetado en cada micro; `pdfjs-dist` está fuera de lo compartido por Native Federation porque su worker es un subpath). Muestra el RIDE por página, con acercar, alejar, imprimir y descargar; en el detalle del comprobante el único botón del RIDE es «Ver RIDE».
- **Partir de una factura:** al elegirla, la nota de crédito toma su número, fecha, comprador y líneas (se quita o rebaja lo que no se acredita, y en cada línea de producto se indica si la mercadería volvió: solo esas regresan al inventario cuando el SRI autoriza); la nota de débito solo la cabecera, porque cobra motivos; la guía de remisión toma el sustento y, si el destinatario no tiene bienes, los de la factura. La búsqueda acepta cualquier parte del número (con o sin guiones), la cédula o RUC, o el nombre.
- **Imprimir:** `imprimirPdf` (RIDE) e `imprimirTexto` (ticket, `GET /comprobantes/{id}/ticket?formato=texto`, con el ancho de papel que la empresa elige en «Datos de la empresa»; un solo botón) abren el diálogo de impresión del navegador. Están en la tabla de comprobantes, en el detalle y al terminar de emitir factura, notas y liquidación (la guía y la retención no tienen ticket). Al terminar de emitir cualquier comprobante, «Ver RIDE» lo abre en el visor; si el SRI todavía no lo autoriza, avisa que hay que reintentar. En las notas de crédito y débito se busca la factura autorizada que se corrige (número, cédula/RUC o nombre) y llena número, fecha y comprador; en la guía de remisión, cada destinatario puede buscar un cliente guardado y la factura que sustenta el traslado. Las tablas de reportes terminan con una fila de totales de todas las filas de la consulta (no solo de la página); no se suman precios unitarios ni conteos que repiten comprobantes.
- **Altas y filas de una lista:** una tabla, un botón «Agregar» encima y los campos en `ui-dialogo-formulario`; el error de guardar sale dentro del diálogo y no en la pantalla de fondo. Quedan con filas editables en línea retención (documentos, impuestos, retenciones), guía de remisión (destinatarios, bienes) y las líneas manuales de factura.
- **Errores de validación:** `obtenerMensajeDeError` agrega el campo y el motivo de `details` (`Falló la validación: costoUnitario: debe ser mayor que 0.0 (GEN-400-001)`).
- **Constantes en lugar de textos sueltos:** `ROL` en `comun`; `TIPO_ITEM`, `TIPO_MOVIMIENTO`, `AGRUPACION` y `ESTADO_COMPROBANTE` en el dominio de cada micro.
- **Número de documento:** donde se muestra el id de un comprobante se muestra también su número `001-001-000000123` (se arma con la clave de acceso: `armarNumeroDesdeClaveAcceso`). Los estados de los pasos de la saga se ven en español (`RECIBIDO`, `ENVIADO`, `NOTA`) y sus nombres en `UPPER_SNAKE`.

## 7. Listados y exportación

Todo endpoint que lista o exporta es paginado (`page` desde 0, `limit` hasta 200, `sort`, filtros) y responde `{items, page, limit, total, totalPages}`; el total va en el cuerpo. No hay CSV en el servidor: `ui-tabla-paginada` recorre las páginas de 200 en 200 y arma el archivo. Ninguna pantalla pagina, ordena ni exporta por su cuenta. Las columnas de cantidades, dinero y porcentajes se alinean a la derecha (`numerica: true` en la columna, clase `numerica` en las tablas escritas a mano); en reportes y catálogos sale del formato o tipo del dato.

## 8. Catálogos y combos

Un combo muestra un nombre legible en `texto` y el código del servicio en `valor`. Lo que es catálogo vive en la base y se carga con `ListaCatalogo` desde `GET /catalogos/{catalogo}` (solo activos).

La fila que un formulario nuevo trae elegida la dice el propio catálogo: la columna `predeterminado` llega en esas mismas filas (no hay otra llamada) y se marca desde «Catálogos del SRI»; `ListaCatalogo.predeterminado` y `buscarPredeterminado` la leen. La tienen `forma_pago`, `tipo_identificacion`, `tipo_comprobante`, `tarifa_impuesto` (una por impuesto), `impuesto_retencion`, `retencion` (una por impuesto), `sustento_tributario`, `unidad_medida`, `ambiente`, `tipo_establecimiento`, `tipo_item` y `agrupacion_reporte`. Sin ninguna fila marcada, cada formulario usa su valor de respaldo.


| Catálogo | Tabla (comprobantes-service) | Lo usan |
|---|---|---|
| Tipo de comprobante | `tipo_comprobante` | consulta, plantillas, reportes |
| Tipo de identificación | `tipo_identificacion` | clientes, emisión |
| Formas de pago, tarifas e impuestos | `forma_pago`, `tarifa_impuesto`, `impuesto` | emisión, inventario |
| Unidad de medida | `unidad_medida` | inventario (formulario de ítems) |
| Ambiente y régimen RIMPE | `ambiente`, `regimen_rimpe` | configuración de la empresa; emisión (leyenda RIMPE) |
| Estado de la saga | `estado_saga` | operaciones (filtro y nombre del estado de cada saga) |
| Pasos de la saga y sus estados | `paso_saga`, `estado_paso_saga` | operaciones y consulta de comprobantes (historial) |
| Estado del envío al SRI y del correo | `estado_envio_sri`, `estado_correo` | consulta de comprobantes (historial) |
| Color de la interfaz | `color_interfaz` | color de la aplicación y del RIDE por empresa |
| Estados del comprobante | `estado_comprobante` | consulta de comprobantes (filtro, tabla y detalle) |
| Tipo de establecimiento | `tipo_establecimiento` | configuración de la empresa |
| Tipo de ítem y de movimiento | `tipo_item`, `tipo_movimiento` | inventario (ítems, kárdex y sentido del ajuste) |
| Efecto de un permiso | `efecto_permiso` | usuarios y permisos |
| Agrupación de un reporte | `agrupacion_reporte` | reportes |

La lista de reportes queda en el código: cada reporte es una opción de menú en la base y lo que hay en `catalogo-reportes.ts` (columnas, filtros y ruta) es parte de la pantalla. Los combos Sí/No, Activo/Inactivo y «Todos» son de interfaz y no son catálogo.

La primera fila de un combo la decide `ui` (`calcularMarcador`): «Seleccione...» en gris y sin poder volver a elegirla cuando no hay nada elegido, ninguna cuando la lista ya trae su fila vacía («Todos») y el texto de `marcador` como fila elegible cuando dejar el campo vacío es una respuesta válida («Sin unidad»). Los combos de bodega (ítem y kárdex) listan solo las bodegas activas de la empresa y dejan elegida la principal.

## 9. Configuración y despliegue

- `public/config.json` en desarrollo; en el contenedor se genera al arrancar desde variables de entorno (`despliegue/config.json.template`, valores por defecto en `despliegue/05-valores-por-defecto.envsh`). Una imagen sirve para todos los ambientes.
- Variables por micro (claves de su `config.json`): `administracion` usa `API_IDENTIDAD_URL`, `API_EMPRESAS_URL`, `API_NOTIFICACIONES_URL` y `API_CATALOGOS_URL`; `ventas` usa `API_URL` (comprobantes), `API_EMPRESAS_URL`, `API_INVENTARIO_URL`, `API_SAGAS_URL`, `API_SRI_URL` y `API_NOTIFICACIONES_URL`; `operaciones` usa `API_SAGAS_URL` y `API_CATALOGOS_URL`; `inventario` y `super-administracion` conservan las suyas.
- Puertos de los servicios en desarrollo: firma-electronica 8091, inventario 8092, comprobantes 8093, sri-conector 8094, notificacion 8095, orquestador 8096, identidad 8097.
- Desarrollo local: el navegador llama directo a cada servicio (CORS con `http://localhost:4200`; `CORS_ORIGINS` solo admite 4200, 3000 y 5173, así que un micro abierto solo en su puerto da 403).
- Kubernetes (`facturacion-despliegue`): seis imágenes (`shell-facturacion` y los 5 micros), cada una con su Deployment, Service, HPA, PDB y NetworkPolicy en `base/frontend/<app>`. El shell y cada micro tienen su propio host en `overlays/<ambiente>/ingress-frontend.yaml` (el shell carga cada micro desde su origen); las URL del API (`https://<host del API>/<servicio>/api/v1`), los orígenes que permiten la CSP del shell y el CORS de los micros (`ORIGEN_SHELL`) salen de los ConfigMaps `<app>-config` de cada overlay, y `CORS_ORIGINS` de los servicios lleva el origen del shell. El CI (GitHub y GitLab) corre lint, pruebas y build del frontend y publica las 5 imágenes junto con las de los servicios.
- Imagen: nginx sin root en 8080, `/salud`, CSP y cabeceras de seguridad, logs JSON por stdout con `traceparent`.
- Telemetría: Grafana Faro (errores y Web Vitals, sin datos personales) hacia Alloy.
- `npm start` no recompila `comun`: tras cambiar `comun/src` se corre `npm run build` en `comun`.
- Tras `npm run build` en una app con su servidor de desarrollo levantado, se borra `node_modules/.cache/native-federation` de esa app y se reinicia: el build deja ahí las librerías compartidas compiladas para producción y el navegador falla con `ngDevMode is not defined` («No se pudo iniciar la aplicación»).

## 10. Estado

**Implementado, con lint, pruebas y build en verde:** shell, los 5 micros de la sección 2 (12 módulos), `comun`, `ui`.

**`operaciones`:** lint, 22 pruebas y build en verde; sin recorrer en el navegador con una empresa activa (listado y detalle de sagas, reintento y reenvío masivo de correos fallidos).

**Probado en un navegador con datos reales:** el shell cargando micros por Native Federation (Angular compartido una sola vez, token de la empresa activa) con los módulos `cuenta-usuario`, `administracion-accesos` y `configuracion-empresa`. Con los micros ya agrupados (`administracion`, `ventas`) y con `inventario` y `super-administracion` solo hay lint, pruebas, build y respuesta de los servidores de desarrollo; falta recorrerlos en el navegador, en especial el cambio de módulo dentro de un mismo micro y qué token lleva cada petición en `administracion` (sesión para identidad, empresa para las demás).

**Sin probar en el navegador:**
- Guardar datos de la empresa, subir `.p12` y logo, revocar el certificado, crear o editar un punto de emisión, el color del RIDE y las pantallas con rol LECTURA u OPERADOR.
- Usuarios: alcance al cambiar el rol, cambio de empresa en la barra superior y el caso sin empresa activa.
- Inventario, emisión, consulta (incluido «Reenviar correo», que envía un correo real; «Registrar anulación» exige ADMIN), clientes (con `clientes:write` y con solo lectura) y reportes (rango de 366 días, sin datos, valoración).
- Los combos de catálogo contra la API real y los formularios en rejilla de 12 columnas y los estilos responsivos en teléfono y tableta.
- Native Federation en producción (imagen nginx, CSP frente al import map, `NG_BUILD_OPTIMIZE_CHUNKS=0`), renovación del token de empresa en una sesión larga, `dev:solo`, menú vacío, avisos tipo toast, `init` completo del generador.
- Con servicios levantados: un usuario con DENEGAR `inventario:write` debe recibir 403 `GEN-403-007` al crear un ítem y la emisión por api-key no debe cambiar.
- Pantallas con pruebas de componente y de fachada pero sin recorrer en el navegador (falta la contraseña de un usuario de desarrollo): guía de remisión, retención con los códigos de renta (porcentaje escrito dentro del rango del código), selector de empresa de las api-keys, entrada, ajuste y traspaso del kárdex con la bodega principal elegida, el marcador «Seleccione...» en gris y el botón Editar de categorías e ítems (desplaza la vista al formulario).
- El combo de categorías del formulario de ítems no se pudo reproducir vacío: con la empresa activa distinta de la dueña de las categorías no hay opciones; comprobarlo con la empresa de las categorías cargadas.

Todos los tipos de comprobante del backend tienen pantalla de emisión. Cada tipo nuevo es una pantalla con su puerto de emisión y su adaptador; los que llevan comprador y detalle extienden `FachadaFactura`, y la opción de menú se siembra en `identidad` (`opcion_menu`).

**No existe:**
- Recorrido en el navegador de: emitir desde las tablas con diálogo hasta `AUTORIZADO`, cambiar y cancelar una fila existente, y guardar un impuesto o una retención (falta elegir sus catálogos).
- Clientes generados del OpenAPI y prueba de contrato.

## 11. Decisiones abiertas

- **Quién es super administrador.** La tabla `identidad.usuario_rol_plataforma` (V41; usuario + rol de plataforma, hoy solo `SUPER_ADMIN`); se otorga con `./scripts/rol-plataforma.sh otorgar <correo>`. Sin filas, nadie ve el módulo `super-administracion` ni obtiene el token de plataforma.

## Cuentas, primer ingreso y tablero

- **Alta desde «Agregar usuario»** (`administracion-accesos`): si el correo no tiene cuenta se piden nombres y apellidos; identidad la crea con el correo como contraseña inicial y notificación envía la invitación (plantilla fija `invitacion-cuenta`, no editable desde «Plantillas de correo»).
- **Primer ingreso:** mientras la contraseña sea la inicial, la sesión solo permite ver el perfil y cambiarla (`IDE-403-007`) y el shell muestra la pantalla obligatoria de cambio.
- **Sin sesión:** `/recuperar-password` pide el enlace o, con `?token=`, define la contraseña.
- **Tablero de decisiones:** gráficos con Chart.js (`presentacion/grafico`) y comparación de la venta neta con el período anterior de igual duración.
- **`ui-avisos`:** pinta el resultado y los errores de cada pantalla.

## Colores de la empresa
Se configuran en "Datos de la empresa" (ajustes de `configuracion_empresa`):
- `empresa.color1` (`#RRGGBB`): el color del número del documento en el RIDE; se elige del catálogo `color_interfaz` (su columna `hex`).
- `empresa.color_clase`: el color principal de la aplicación. Es un código del catálogo `color_interfaz` (pantalla de
  catálogos del super administrador). El shell lo lee con `GET /empresas/api/v1/apariencia/{ruc}` (`rutaApariencia` en
  `config.json`, variable `RUTA_APARIENCIA` en el contenedor) y pone la clase `color-<código>` en `<html>`.

Un color nuevo necesita su fila en el catálogo y su clase en la sección «Colores de la interfaz» de `ui/src/estilos/general.css`.
