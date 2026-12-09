# Diseño del sistema contable como microservicios (integrado con facturación electrónica)

Fecha del análisis: 2026-12-06. Autor: análisis de solo lectura; no se modificó ningún archivo de código ni de datos.

**Convención de este documento.** Cada afirmación sobre el sistema existente lleva una de tres marcas:
- **[Verificado]** lo leí en el archivo indicado.
- **[Inferido]** lo deduzco de lo leído, sin ejecutarlo.
- **[Supuesto]** es una decisión o suposición mía, no un hecho del código.

El sistema existente es `D:\ProyectosJazzMily\sistema-contable-ec` (en adelante "el sistema viejo", nombre de paquete `ecucontable-pro`). La facturación es esta carpeta (`facturacion-electronica-ec`).

---

## 1. Resumen ejecutivo y recomendación

**Qué es el sistema viejo.** Una aplicación única Next.js 16 + React 19 + TypeScript con rutas API que hablan directo a PostgreSQL con `pg` y SQL escrito a mano, 475 archivos `.ts/.tsx`, módulos por carpeta (contabilidad, compras, facturación, bancos, cartera, inventario, activos, rrhh, impuestos, caja chica, buzón, seguridad, configuración) **[Verificado: `package.json`, `src/modules/*`, `src/app/api/**/route.ts`]**. Es multiempresa por una columna `empresa_id` en casi todas las tablas.

**Conclusión sobre su reutilización.** No sirve como base de código para los microservicios. Sirve como **referencia funcional** (qué procesos contables existen, qué cuentas parametrizar, qué trae un ATS). Razones verificadas:
1. No tiene ninguna prueba automática (0 archivos `*.test.*` / `*.spec.*` en `src`).
2. El esquema SQL del repositorio no coincide con el SQL que ejecuta el código (columnas y tablas distintas), y el archivo de esquema ni siquiera es ejecutable tal cual (sección 2.4).
3. El proceso contable central tiene huecos: **las facturas de venta no generan asiento** (solo notas de crédito y débito), el cierre de periodo es una simulación y no existe una tabla de periodos (sección 2.5).
4. Seguridad débil: secreto JWT con valor por defecto en el código, cabeceras `x-empresa-id`/`x-usuario-id` aceptadas sin token, `console.log` del token (sección 2.7).
5. Es un monolito con SQL embebido en repositorios, sin paginación en los listados contables principales y con reglas de negocio mezcladas con persistencia; portarlo a Quarkus hexagonal sería reescribir de todos modos.

**Recomendación principal.**
- Construir el módulo contable como **microservicios Quarkus nuevos** que sigan las reglas de este repositorio (hexagonal, catálogo de errores, Flyway con `COMMENT`, outbox/inbox), empezando por **un solo servicio, `contabilidad-service`** (libro mayor, plan de cuentas, periodos, asientos, reportes, contabilización automática y conciliación). Los demás (compras, cartera, tesorería, impuestos, activos fijos, nómina) se agregan por fases.
- Integrar con facturación **solo por eventos Kafka con outbox e inbox** (event-carried state transfer, como ya hace `ComprobanteAutorizado` con el RIDE embebido). Contabilidad es un consumidor río abajo de la saga: **no entra a la saga ni al orquestador**, porque si contabilidad falla la emisión de un comprobante no debe fallar ni compensarse.
- Hay un hallazgo que condiciona todo: **el evento actual `ComprobanteAutorizado` no sirve para contabilizar** (solo se publica si el comprador tiene correo y no lleva subtotales, impuestos ni documento modificado). Hace falta un evento nuevo en `comprobantes-service` (sección 4.3). Es el primer trabajo (Fase 0) y es un cambio en facturación, no en contabilidad.
- La consistencia entre facturación y contabilidad es **eventual y se vigila activamente**: asiento único por (comprobante, evento) con clave natural, totales de control diarios que facturación publica y contabilidad compara, cola visible de pendientes y comando de republicación (sección 4.7).
- Usar el sistema viejo para: lista de procesos contables a cubrir, mapeo "tipo de operación → cuentas", plan de cuentas semilla y estructura del ATS, siempre revisando contra la normativa vigente.

---

## 2. Inventario del sistema existente

### 2.1 Qué leí (rutas concretas)

Todas bajo `D:\ProyectosJazzMily\sistema-contable-ec` salvo indicación.

| Área | Archivos leídos | Cuánto |
|---|---|---|
| Resumen y metadatos | `package.json`, `README_FINAL.md` (primeras 200 líneas), `docs/estructura carpetas.txt` (prompt de diseño), `docs/funcionalidades implementadas sistema contable.txt` (inicio), `.agent/rules/estilos.md` (inicio) | parcial |
| Esquema | `database/postgresql_schema.sql` (1736 líneas: contabilidad, terceros, bancos, cartera, facturación, activos, impuestos, compras, buzón, seguridad), `database/postgresql_schema_configuracion.sql` (parámetros, retenciones, menú), `database/postgresql_schema_empresa_seguridad.sql`, `database/migrations/019_retenciones_impuestos.sql`, `sql/migrations/024_rename_cartera_and_fix_schema.sql`, `database/setup_descarga_robot.sql` (encabezado) | tablas sí; comentarios de columna no |
| Contabilidad | `src/modules/contabilidad/domain/types.ts`, `domain/services/PeriodoService.ts`, `infrastructure/ContabilidadRepository.ts` (400 de 688 líneas completas, el resto por índice de consultas), `application/services/ParametrosContablesValidator.ts`, `application/useCases/*` (solo tamaño) | alto |
| Quién genera asientos | `src/modules/facturacion/infrastructure/FacturacionRepository.ts` (NC), `src/app/api/facturacion/emitir/route.ts`, `vender/route.ts`, `notas-debito/emitir/route.ts` (fragmento), `src/modules/compras/infrastructure/ComprasRepository.ts` (líneas 270-420), `src/modules/bancos/infrastructure/BancosRepository.ts` (130-200), `src/modules/inventario/infrastructure/KardexRepository.ts` (130-175), `src/modules/rrhh/infrastructure/NominaRepository.ts` (150-200), `src/modules/activos/domain/services/DepreciacionService.ts` | muestreo |
| Impuestos | `src/modules/impuestos/domain/services/AtsGenerator.ts` completo, `src/app/api/impuestos/route.ts` completo, `ImpuestosRepository.ts` (firmas) | alto |
| Reportes | `src/modules/reportes/infrastructure/ReportesRepository.ts` completo | completo |
| Seguridad | `src/shared/infrastructure/auth/jwt.ts` (60 líneas), `src/shared/middleware/authContext.ts`, `src/shared/infrastructure/database/postgresql.ts`, `src/modules/seguridad/application/services/PermissionService.ts` | alto |
| Listados | `find` de `src/modules`, `src/app/api/**/route.ts`, `database/*` | estructura |

**Lo que NO leí (no afirmo nada de ello):** los componentes de UI, `extractoParser.ts` (bancos), el código del robot de descarga del SRI (solo vi el SQL de apoyo), la mayor parte de `NominaRepository` (cálculo de rol de pagos, décimos, IESS), `CarteraRepository`, `DepreciacionRepository`, `CajaChica`, las rutas de reportes `libro-mayor`/`flujo-efectivo`/`cambios-patrimonio` más allá de los nombres de sus consultas, `openapi.yaml`, los `seed_data*.sql` (solo vi que `seed_data_legacy.sql` inserta `contabilidad.plan_cuentas` en la línea 105) y los PDF/Word de `docs/`. No ejecuté nada ni abrí `.env`.

### 2.2 Stack y estructura de módulos **[Verificado]**

- Next.js `^16.1.3` (App Router), React `^19.2.3`, TypeScript `~5.8.2`, Tailwind 4, `pg` `^8.17.1`, `jsonwebtoken`, `jspdf` / `xlsx` para exportar, `recharts`, `xadesjs`/`xmldsigjs`/`xml-crypto` (firma), `libxmljs2`/`xsd-schema-validator` (XSD), `playwright` + `puppeteer-extra-plugin-stealth` (robot de descarga del SRI).
- `src/modules/<dominio>/{domain,application,infrastructure,hooks,ui}` (arquitectura limpia a medias: muchos módulos solo tienen `infrastructure` con SQL). Módulos: activos, administracion, auditoria, bancos, buzon, caja-chica, cartera, compras, configuracion, contabilidad, dashboard, directorio, facturacion, impuestos, inventario, planes, reportes, rrhh, seguridad, shared.
- Hay más de 100 rutas `route.ts` en `src/app/api` (contabilidad: asientos, cuentas, centros-costos y 7 reportes; facturación: emitir/vender, notas de crédito/débito con `reemitir`, guías, proformas, retenciones; compras: registrar con retención, cargar XML, liquidaciones, notas de crédito, órdenes, descarga robot; nómina: empleados, roles, vacaciones, préstamos, liquidaciones, planilla IESS; bancos, cartera, activos, caja chica, impuestos, auditoría).
- Un único pool `pg` (`max: 20`), contexto de empresa/usuario con `set_config('app.current_empresa_id', ...)` que solo se usa para los triggers de auditoría, no para aislar datos (no hay `ROW LEVEL SECURITY`: `grep` sin resultados en `database/*.sql`).

### 2.3 Modelo de datos (tablas que existen en el archivo de esquema) **[Verificado: `database/postgresql_schema*.sql`]**

Esquemas de Postgres: `seguridad, contabilidad, directorio, inventario, nomina, bancos, cartera, facturacion, auditoria, configuracion, caja_chica, buzon, compras, activos, impuestos`.

| Esquema | Tablas |
|---|---|
| `seguridad` | `empresas` (RUC único, razón social, `es_obligado_contabilidad`, `es_contribuyente_especial`, logo, colores), `usuarios`, `usuarios_empresas`, `roles`, `usuarios_roles`, `permisos`, `roles_permisos`, `planes`, `planes_permisos` |
| `contabilidad` | `plan_cuentas`, `centros_costos`, `asientos`, `asientos_detalles` |
| `directorio` | `terceros` (clientes, proveedores, empleados en una tabla, con `cuenta_contable_cxc/cxp`) |
| `inventario` | `categorias_producto`, `bodegas`, `productos`, `kardex_movimientos` |
| `bancos` | `bancos_cuentas` (con `cuenta_contable_codigo`), `bancos_movimientos`, `bancos_conciliaciones` |
| `cartera` | `cartera_documentos` (CXC/CXP), `cartera_anticipos`, y en un bloque posterior `anticipos`, `transacciones` (duplicado histórico, ver 2.4) |
| `facturacion` | `comprobantes_electronicos`, `comprobantes_detalles`, `comprobantes_forma_pago`, `transportistas`, `proformas`, `proformas_detalle`, `retenciones_impuestos` (migración 019) |
| `compras` | `compras`, `compras_detalle`, `compras_forma_pago`, `ordenes`, `ordenes_detalles`, `notas_credito`, `notas_credito_detalles`, `descargas_robot` y comprobantes descargados (`setup_descarga_robot.sql`) |
| `activos` | `activos_fijos`, `depreciaciones` (única por activo y periodo `YYYY-MM`), `bajas` |
| `impuestos` | `formularios` (tipo 101/104, periodo, `total_ventas`, `total_compras`, `valor_a_pagar`, `xml_data`), `ats` (periodo, `xml_data`) |
| `buzon` | `comprobantes_recibidos` |
| `nomina` (archivo `postgresql_schema_rrhh.sql`) | `empleados`, `empleados_contratos`, `cargas_familiares`, `nomina_roles`, `asistencia`, `vacaciones`, `prestamos`, `liquidaciones`; el código usa además `prestamos_cuotas` (migración `20260416_add_prestamos_cuotas.sql`), `areas` y cargos |
| `configuracion` | `sucursales`, `puntos_emision` (+ secuenciales y asignación a usuarios), `codigos_retencion` (por empresa: código, concepto, porcentaje, tipo RENTA/IVA), `parametros`, `sri_ambiente`, `sri_certificados`, `catalogos_tipos`, `catalogos_items`, `menu_items`, `menu_item_roles` |
| `auditoria` | `auditoria_logs`, `intentos_acceso_no_autorizado`; función `audit_trigger_function()` con trigger en decenas de tablas |

**Lo que NO existe en el modelo (y que una contabilidad seria necesita):**
- **Tabla de periodos o ejercicios fiscales.** El "cierre" es una sola columna `configuracion.parametros.fecha_cierre DATE` por empresa **[Verificado]**.
- **Saldos por periodo.** Solo existe `plan_cuentas.saldo` (un saldo acumulado que ningún código que leí mantiene; los reportes lo recalculan sumando `asientos_detalles` con subconsultas correlacionadas por cuenta).
- **Centro de costo por línea** en el esquema (solo en la cabecera `asientos.centro_costo_id`); el código inserta `asientos_detalles.centro_costo_id`, columna que el archivo de esquema no declara.
- **Trazabilidad asiento ↔ documento origen.** No hay columna `origen`; el origen se infiere del prefijo del número (`NCV-`, `ND-`, `BNK-`, `AJU-`, `ANT-`, `PREST-`) **[Verificado en los repositorios]**. Solo `activos.depreciaciones.asiento_id`, `activos.bajas.asiento_id` y `nomina.prestamos.asiento_id` apuntan al asiento.
- **Tabla de impuestos por línea de compra ni retenciones recibidas.** `compras.compras` guarda `tiene_retencion`, `estado_retencion` y `nro_retencion`, no el detalle de la retención.

### 2.4 Divergencias entre el esquema y el código **[Verificado por lectura; no ejecuté nada]**

| Hallazgo | Dónde |
|---|---|
| El código inserta/consulta `asientos_detalles.glosa`, `asientos_detalles.centro_costo_id`, `asientos_detalles.created_at`; el esquema declara `concepto` y no las otras | `ContabilidadRepository.ts` líneas 19-32, 80-92, 131-137 vs `postgresql_schema.sql` líneas 140-147 |
| `deleteCuenta` usa `plan_cuentas.padre_codigo`; el esquema no tiene esa columna | `ContabilidadRepository.ts` línea 191 |
| `FacturacionRepository` inserta `comprobantes_electronicos.tipo_comprobante_id` (FK a `catalogos_items`); el esquema declara `tipo_comprobante` (enum) | `FacturacionRepository.ts` ~línea 290 vs esquema línea 588 |
| `ComprasRepository` inserta `cartera_documentos (empresa_id, tipo, tercero_id, ...)`; el esquema exige `tipo_cartera`, `tipo_documento`, `tercero_nombre`, `usuario_id` (NOT NULL) | `ComprasRepository.ts` línea 354 vs esquema línea 512 |
| `AtsGenerator` consulta `compras.compras_detalles` (el esquema dice `compras_detalle`) y la columna `autorizacion` de `comprobantes_electronicos` (no existe; hay `numero_autorizacion`) | `AtsGenerator.ts` líneas 21-31, 76 |
| `parametros` declara dos veces `cuenta_sueldos`, `cuenta_aporte_patronal`, `cuenta_decimo_tercero`, ... (Postgres rechaza un `CREATE TABLE` con columnas repetidas) | `postgresql_schema_configuracion.sql` líneas 277-340 |
| `empresas` contiene `logo TYPE BYTEA USING NULL;` dentro del `CREATE TABLE` (no es SQL válido ahí) | `postgresql_schema_empresa_seguridad.sql` |
| `estado_comprobante` de facturación tiene `DEFAULT 'BORRADOR'` pero el enum no incluye `BORRADOR` | esquema líneas 585 y ~620 |

Además `git status` del repositorio viejo muestra varios archivos de `database/migrations/` como borrados del árbol de trabajo (vi al menos 008 a 014 con estado `D`). Parte de estas divergencias puede deberse a migraciones que ya no están; no puedo afirmarlo **[Inferido]**. Conclusión práctica: el esquema real de la base del sistema viejo solo se conoce inspeccionando esa base de datos, no sus archivos.

### 2.5 Contabilidad: flujos reales **[Verificado]**

- **Asientos.** Estados `BORRADOR | MAYORIZADO | ANULADO`; tipos `DIARIO, INGRESO, EGRESO, AJUSTE, CIERRE, APERTURA` (en el tipo TypeScript solo `INGRESO|EGRESO|DIARIO`). `saveAsiento` valida partida doble con tolerancia de 0,01, genera el número con `MAX(CAST(numero AS INTEGER)) + 1` por empresa y año **sin bloqueo** (condición de carrera) y rellena con ceros a 6 dígitos. Como otros módulos insertan números con prefijo (`NCV-000123`, `BNK-...`), ese `CAST` falla en Postgres cuando encuentra uno no numérico **[Inferido: no ejecutado]**.
- **Anular** un asiento es `UPDATE ... SET estado = 'ANULADO'`: sin asiento inverso, sin comprobar periodo, sin motivo (`anularAsiento`, líneas 143-148).
- **Plan de cuentas.** Código jerárquico con puntos (`1.1.01`), nivel = número de segmentos, `acepta_movimiento`, `activo`, único por empresa. Clases por primer dígito: 1 activo, 2 pasivo, 3 patrimonio, 4 ingresos, 5 y 6 gastos (el estado de resultados usa `LEFT(codigo,1) IN ('4','5','6')`).
- **Reportes** (`ContabilidadRepository`): balance general (árbol con suma de hijos y verificación `A = P + Pat`, que ignora el resultado del ejercicio), estado de resultados, libro mayor (por cuenta), libro diario (con filtro por centro de costo), balance de comprobación por nivel, flujo de efectivo (por tipo de asiento, no por método NIIF), cambios en el patrimonio. **Sin paginación**, salvo `getPlanCuentasPaginado`. Solo cuentan asientos `MAYORIZADO`.
- **Cierre.** `PeriodoService.validarFecha` existe pero **nadie lo llama** (`grep` de `PeriodoService` solo encuentra su definición). `ejecutarCierreAnual` devuelve `"Cierre anual simulado exitosamente"` sin hacer nada. La validación efectiva es `ParametrosContablesValidator.validarFechaCierre`, usada en emisión de factura/NC/ND, compras y nómina, **pero no al crear un asiento manual** (la ruta `app/api/contabilidad/asientos` y los casos de uso de contabilidad no mencionan el cierre).
- **Parametrización contable.** `configuracion.parametros` tiene una fila por empresa con ~35 columnas `cuenta_*` (caja, IVA ventas/compras, CXC, CXP, anticipos, ventas, devolución de ventas, compras, inventario, retenciones por pagar, costo de ventas, nómina, décimos, activos fijos, etc.) más porcentajes laborales (`aporte_personal_iess` 9,45; `aporte_patronal_iess` 12,15; `fondo_reserva_porcentaje` 8,33; `sbu`; `divisor_vacaciones`). `ParametrosContablesValidator` rechaza la operación si falta alguna cuenta de su módulo. **Es la mejor idea del sistema viejo** y la rediseñamos como reglas de contabilización (sección 3.1).
- **Quién genera asientos** (todos dentro de la misma transacción de la operación, estado `MAYORIZADO` directo, sin borrador):
  - Nota de crédito de venta (`FacturacionRepository.registrarNotaCredito`): el asiento se inserta **antes** de llamar al SRI (el paso "6. SRI" va después de la transacción), de modo que una nota rechazada deja asiento. Debe cuenta de ventas e IVA, haber CXC; descuenta `cartera_documentos`.
  - Nota de débito (`notas-debito/emitir/route.ts`): asiento `ND-...`, debe CXC, haber ventas; crea documento en cartera.
  - **Factura de venta: no hay asiento ni documento de cartera.** Busqué `asiento`, `cartera` y `kardex` en `modules/facturacion` y `app/api/facturacion`: solo aparecen en NC y ND.
  - Compra (`ComprasRepository.generarAsientoContableCompra`): debe inventario (o compras) e IVA compras, haber CXP por `total - retenciones`, haber retenciones renta/IVA por pagar; además actualiza stock, kardex con costo promedio, cartera CXP y emite la retención al SRI desde el mismo flujo.
  - Banco (`BancosRepository.registrarMovimiento`), ajuste de inventario (`KardexRepository`), préstamo/anticipo a empleado, roles de pago, depreciación y baja de activos, caja chica, cobros/pagos de cartera (cada uno inserta su asiento).
- **Conciliación bancaria.** `bancos_conciliaciones` es un resumen por fecha de corte (saldo libro, saldo extracto, cheques no cobrados, depósitos en tránsito, diferencia) y `bancos_movimientos.conciliado` marca cada movimiento. Existe `bancos/utils/extractoParser.ts` (no lo leí).
- **Activos fijos.** Línea recta (`DepreciacionService.calcularCuotaMensual = (adquisición - residual) / vida útil`), cuentas por categoría quemadas en el código (`5.2.01.01` ... `1.2.01.05`) aunque `parametros` tiene columnas para ellas.
- **Tributario.**
  - ATS (`AtsGenerator`): arma el XML `<iva>` con compras, ventas, ventas por establecimiento y anulados. Es una versión simplificada con valores fijos: `tipoProv` siempre `01`, `parteRel` `NO`, `formasDePago` siempre `01`, retenciones del bloque de compras en `0.00`, el AIR de la retención lo decide por `SERVICIO`/`BIEN` con `312`/`3440` y porcentajes `1.75`/`2.75` escritos en el código, `baseImponible` y `baseNoGraIva` en cero, y establecimiento/punto de retención `001`/`001`. No lo usaría para declarar.
  - Formulario 104: solo se guarda lo que el usuario envía (`impuestos.formularios`); la generación automática responde `400 "Tipo de formulario no soportado ... aún"` para todo menos ATS. No hay cálculo de casilleros.
  - El módulo `reportes` es una maqueta: `InMemoryReportesRepository` devuelve KPIs inventados con `setTimeout`.

### 2.6 Multiempresa **[Verificado]**

`empresa_id` (UUID) en casi todas las tablas y en todos los `WHERE` de los repositorios; `UNIQUE(empresa_id, codigo)` en plan de cuentas y centros de costo; `usuarios_empresas(usuario_id, empresa_id)`. Las líneas de asiento no llevan `empresa_id` (se alcanzan por la cabecera). **Los roles son globales por usuario** (`usuarios_roles(usuario_id, rol_id)`, sin empresa), pero el token lleva un solo `empresaId`: un usuario tiene el mismo rol en todas sus empresas. Los permisos efectivos son la **intersección** rol ∩ plan de suscripción (`PermissionService.calculateEffectivePermissions`), un modelo comercial (planes/cuotas) que facturación no tiene. El filtrado por tenant depende de que cada consulta incluya `empresa_id`; no hay red de seguridad en la base.

### 2.7 Seguridad **[Verificado]**

- JWT HS256 con secreto compartido y **valor por defecto en el código** (`'ecucontable-secret-key-change-in-production'`, `jwt.ts`), emisor y audiencia fijos, acceso 8 h, refresco 7 días.
- `validateContext` acepta, si no hay token, las cabeceras `x-empresa-id` y `x-usuario-id` como identidad ("compatibilidad durante la migración"): cualquiera que las envíe se hace pasar por cualquier usuario de cualquier empresa. Además hace `console.log('Token:', token)` (registra el token).
- `README_FINAL.md` dice que la contraseña se guarda con SHA-256 **[no verificado en código; es lo que afirma el README]**.
- Auditoría por triggers genéricos de base de datos con `set_config(..., false)` (de sesión, no de transacción) sobre un pool de conexiones: el usuario que queda en la bitácora puede no ser el correcto si una consulta posterior no fija el contexto (`querySimple` no lo fija) **[Inferido]**.

### 2.8 Veredicto por componente

| Componente | Veredicto | Motivo |
|---|---|---|
| Lista de procesos contables (ventas NC/ND, compras con retención, bancos, caja chica, nómina con IESS/décimos, depreciación, ajustes de inventario, préstamos a empleados) | **Referencia** | Cubre el alcance funcional que el dueño espera; revisar cada asiento contra la norma |
| `configuracion.parametros` (cuenta por tipo de operación) y `ParametrosContablesValidator` | **Reutilizar la idea** | Se convierte en reglas de contabilización por tipo de documento (3.1) |
| Plan de cuentas jerárquico por código con puntos, `acepta_movimiento` | **Reutilizar la idea** | Simple y suficiente; agregar naturaleza y padre explícito |
| Plan de cuentas semilla `seed_data_legacy.sql` | **Referencia, previa revisión** | No lo leí completo; hay que validarlo contra el plan de la Superintendencia de Compañías o el que use el dueño |
| Validación de partida doble | **Reutilizar la regla** | Reescribir con `BigDecimal` y restricción en base |
| Esquema SQL, repositorios, rutas API | **Descartar** | Divergen entre sí, sin pruebas, sin paginación, SQL en la capa de infraestructura mezclada con reglas |
| Estructura del ATS (`AtsGenerator`) | **Referencia** | Muestra las secciones, pero está simplificada y con valores fijos; reescribir contra la ficha técnica vigente del ATS (no la leí) |
| `PeriodoService` / `fecha_cierre` | **Descartar** | Se reemplaza por ejercicios y periodos con estado |
| Autenticación y roles | **Descartar** | Se reemplaza por la identidad del ecosistema (sección 5) |
| Planes/cuotas (`seguridad.planes`) | **Fuera de alcance** | No existe en facturación; decisión del dueño (pregunta 12) |
| Robot de descarga del SRI con `playwright-extra` + `stealth` | **No portar** | Raspado del portal con credenciales del contribuyente; riesgo legal y de mantenimiento. Alternativa: carga manual de XML (el sistema viejo ya tiene `compras/cargar-xml`) |
| Firma XAdES y XSD en el sistema viejo | **Descartar** | Facturación ya los resuelve con `firma-electronica-service` |
| Facturación del sistema viejo | **Descartar** | Duplica `comprobantes-service`; contabilidad no emite, solo contabiliza |

---

## 3. Propuesta de microservicios

### 3.1 Principios

- Misma nomenclatura que el proyecto: carpeta `<dominio>-service`, paquete `com.facturacion.<dominio>`, esquema de Postgres propio con su rol (`<dominio>_service`) creado por el stack de `postgres`, migraciones Flyway `V1__...sql` con `COMMENT ON` en toda tabla y columna, `outbox_event` y `processed_message` en cada servicio, tablas y columnas en español, inbox/outbox con `facturacion-commons`, JWT local, listados `{items,page,limit,total,totalPages}` con `page`, `limit` (máx. 200) y `sort` con lista blanca, errores por catálogo (`CON-xxx-nnn`), logs `[CON-nnn]` con `LogCodificado`.
- **Tenant = RUC de 13 dígitos** (`empresa_ruc`), igual que el resto del ecosistema (la empresa "no tiene id" para los servicios, solo el RUC). Toda tabla de negocio lleva `empresa_ruc` y toda consulta lo filtra con `TokenPrincipal`.
- **Sin compartir** records de mensaje ni entidades entre servicios: cada consumidor define su record (como hoy).
- **Dinero:** `numeric(19,2)` en base y `BigDecimal` en dominio; las cantidades `numeric(19,6)`. Nada de `double` (el sistema viejo suma con `parseFloat`).
- **Fechas:** `FechasSri`/`ZonaHoraria` de commons; la fecha contable es una fecha de Ecuador (`date`), no un instante.
- **Valores que cambian con la norma** (tarifas de IVA, códigos y porcentajes de retención, casilleros de formularios) van en catálogos de base de datos, no en código (regla "Sin valores quemados"). El sistema viejo viola esto en el ATS y en la depreciación.
- **Los puertos y prefijos de log son propuestas [Supuesto]** (puertos 8098 en adelante, prefijos `CON`, `CPR`, `CAR`, `TES`, `IMP`, `ACT`, `NOM`); hay que confirmar que no chocan con `env/*.env` y `CATALOGO_ERRORES.md`.

### 3.2 Mapa de servicios

| Servicio | Esquema | Ruta REST | Fase | Responsabilidad |
|---|---|---|---|---|
| `contabilidad-service` | `contabilidad` | `/contabilidad/api/v1` | 1 (MVP) | Libro mayor: plan de cuentas, ejercicios y periodos, asientos, centros de costo, reglas de contabilización, saldos, reportes contables, conciliación contra facturación |
| `compras-service` | `compras` | `/compras/api/v1` | 2 | Registro de compras y gastos recibidos (XML del proveedor o manual), proveedores, retenciones a emitir, retenciones recibidas |
| `impuestos-service` | `impuestos` | `/impuestos/api/v1` | 2 | Formularios 103/104 y ATS desde documentos tributarios (no desde el mayor) |
| `cartera-service` | `cartera` | `/cartera/api/v1` | 3 | Cuentas por cobrar y por pagar por documento, antigüedad de saldos, anticipos, aplicación de cobros y pagos |
| `tesoreria-service` | `tesoreria` | `/tesoreria/api/v1` | 3 | Bancos, caja chica, movimientos, conciliación bancaria |
| `activos-fijos-service` | `activos_fijos` | `/activos-fijos/api/v1` | 4 | Activos, depreciación, bajas |
| `nomina-service` | `nomina` | `/nomina/api/v1` | 4 | Empleados, rol de pagos, beneficios, IESS, préstamos |

**Por qué `contabilidad-service` no incluye "contabilización" como servicio aparte [Supuesto razonado].** Separar el que aplica reglas del que guarda el mayor agrega un salto asíncrono más y una segunda consistencia eventual dentro de contabilidad, sin beneficio mientras haya un solo equipo y un solo mayor. La contabilización va en el mismo servicio detrás de un puerto (`domain.port.ContabilizadorDocumento`), de modo que se pueda extraer después.

**Por qué los demás son servicios y no módulos de uno solo.** Cada uno tiene ciclo de cambio y normativa propios (el ATS y el 104 cambian con resoluciones del SRI; nómina con el IESS y el Ministerio de Trabajo) y cada uno publica un evento contable que `contabilidad-service` consume, igual que facturación. Si el equipo es pequeño, las fases 2 a 4 pueden arrancar como módulos del mismo servicio y separarse luego sin cambiar los contratos de evento.

### 3.3 `contabilidad-service` (detalle)

**Reglas de contabilización (reemplazo de `configuracion.parametros`).** Una regla dice: "para este tipo de documento y evento, genera estas líneas".

```
regla_contabilizacion         (id, empresa_ruc, tipo_documento, evento, activa)
regla_contabilizacion_linea   (id, regla_id, orden, lado DEBE|HABER, cuenta_id, base, codigo_impuesto, codigo_porcentaje, forma_pago)
```
`base` es un valor calculado del evento: `SUBTOTAL_SIN_IMPUESTOS`, `DESCUENTO`, `IMPUESTO` (filtrado por `codigo_impuesto` + `codigo_porcentaje`), `TOTAL`, `RETENCION` (por `codigo_impuesto` y código de retención). Las tarifas de IVA no se escriben en código: la línea "ventas gravadas" se declara por `(codigo_impuesto = '2', codigo_porcentaje = <código del catálogo>)`, de modo que un cambio de tarifa es un dato nuevo. Una regla "plantilla" con `empresa_ruc` nulo sirve de base y la empresa la copia al activar contabilidad.

**Tablas** (todas con `COMMENT ON TABLE/COLUMN` en la misma migración):

| Tabla | PK | Columnas clave | Para qué |
|---|---|---|---|
| `cuenta_contable` | `id uuid` | `empresa_ruc`, `codigo`, `nombre`, `clase` (ACTIVO, PASIVO, PATRIMONIO, INGRESO, COSTO, GASTO), `naturaleza` (DEUDORA, ACREEDORA), `nivel`, `cuenta_padre_id`, `acepta_movimiento`, `activa`; único `(empresa_ruc, codigo)` | Plan de cuentas |
| `ejercicio_fiscal` | `id uuid` | `empresa_ruc`, `anio`, `estado` (ABIERTO, CERRADO); único `(empresa_ruc, anio)` | Año contable |
| `periodo_contable` | `id uuid` | `ejercicio_id`, `empresa_ruc`, `mes`, `fecha_desde`, `fecha_hasta`, `estado` (ABIERTO, CERRADO), `cerrado_por_usuario_id`, `cerrado_en`; único `(empresa_ruc, fecha_desde)` | Periodos con estado (reemplaza `fecha_cierre`) |
| `centro_costo` | `id uuid` | `empresa_ruc`, `codigo`, `nombre`, `centro_padre_id`, `activo` | Contabilidad analítica |
| `asiento` | `id uuid` | `empresa_ruc`, `periodo_id`, `numero`, `fecha_contable date`, `tipo` (DIARIO, APERTURA, AJUSTE, CIERRE), `origen` (MANUAL, FACTURACION, COMPRAS, ...), `estado` (BORRADOR, CONTABILIZADO, REVERSADO), `glosa`, `asiento_reversado_id`, `total_debe`, `total_haber`, `creado_por_usuario_id`, `contabilizado_en`; único `(empresa_ruc, numero)` | Cabecera del libro diario |
| `linea_asiento` | `id uuid` | `asiento_id`, `empresa_ruc`, `orden`, `cuenta_id`, `debe`, `haber`, `centro_costo_id`, `tercero_identificacion`, `referencia`, `concepto`; `check (debe >= 0 and haber >= 0 and (debe = 0 or haber = 0))` | Líneas con `empresa_ruc` propio (el sistema viejo no lo tiene) |
| `secuencia_asiento` | `(empresa_ruc, ejercicio_id, tipo)` | `ultimo_numero` | Numeración con bloqueo (`SELECT ... FOR UPDATE`), sin `MAX()+1` |
| `saldo_cuenta_periodo` | `(empresa_ruc, cuenta_id, periodo_id)` | `debe`, `haber` | Saldos mantenidos en la misma transacción del asiento; el balance de comprobación y el mayor leen de aquí |
| `origen_contable` | `id uuid` | `empresa_ruc`, `servicio_origen`, `tipo_documento`, `documento_id`, `clave_acceso`, `evento` (AUTORIZACION, ANULACION), `version`, `fecha_documento`, `importe_origen`, `estado` (CONTABILIZADO, PENDIENTE_REGLA, PENDIENTE_PERIODO, ESPERA_AUTORIZACION), `motivo_pendiente`, `asiento_id`, `recibido_en`; **único `(empresa_ruc, documento_id, evento)`** | Trazabilidad documento → asiento; es la base de la idempotencia de negocio y de la conciliación |
| `regla_contabilizacion`, `regla_contabilizacion_linea` | `id uuid` | ver arriba | Cuentas por tipo de operación |
| `tercero_contable` | `id uuid` | `empresa_ruc`, `tipo_identificacion`, `identificacion`, `razon_social`; único `(empresa_ruc, identificacion)` | Réplica mínima alimentada por los eventos (la llave natural es la identificación, no un id compartido) |
| `control_comprobantes_local` | `(empresa_ruc, fecha, tipo_comprobante, ambiente)` | `cantidad`, `subtotal`, `importe_total`, `impuestos jsonb` (resumen por impuesto/tarifa), `recibido_en` | Totales de control publicados por facturación (4.7) |
| `discrepancia_conciliacion` | `id uuid` | `empresa_ruc`, `fecha`, `tipo` (SIN_ASIENTO, ASIENTO_SIN_COMPROBANTE, IMPORTE_DISTINTO, DUPLICADO, TOTALES_DISTINTOS), `documento_id`, `importe_origen`, `importe_contable`, `estado` (ABIERTA, RESUELTA, IGNORADA), `detectada_en`, `resuelta_por_usuario_id`, `nota` | Resultado de la conciliación |
| `outbox_event`, `processed_message` | como los demás servicios | | Eventos hacia afuera / inbox por `eventId` |

Ejemplo de migración (convención del proyecto, muestra un subconjunto):

```sql
create table periodo_contable (
    id uuid primary key,
    ejercicio_id uuid not null references ejercicio_fiscal (id),
    empresa_ruc varchar(13) not null,
    mes smallint not null check (mes between 1 and 12),
    fecha_desde date not null,
    fecha_hasta date not null,
    estado varchar(10) not null check (estado in ('ABIERTO', 'CERRADO')),
    cerrado_por_usuario_id uuid,
    cerrado_en timestamptz,
    constraint uq_periodo_empresa_desde unique (empresa_ruc, fecha_desde)
);
comment on table periodo_contable is 'Periodo mensual de un ejercicio fiscal. Un asiento solo puede contabilizarse en un periodo ABIERTO.';
comment on column periodo_contable.empresa_ruc is 'RUC de 13 dígitos de la empresa dueña del periodo (tenant).';
comment on column periodo_contable.estado is 'ABIERTO: admite asientos. CERRADO: no admite asientos nuevos ni reversos con fecha dentro del periodo.';
comment on column periodo_contable.fecha_desde is 'Primer día del periodo, fecha de Ecuador.';
-- ...(un COMMENT por cada columna restante)
```

**Integridad del mayor (a nivel de base).** Un asiento `CONTABILIZADO` no se actualiza ni se borra (trigger que lo impide); corregir es reversar con otro asiento. Que `total_debe = total_haber` y que cada línea apunte a una cuenta con `acepta_movimiento` se comprueba en el dominio (`Asiento.contabilizar`) y se refuerza con una restricción diferida o un trigger de constraint **[Supuesto de diseño, hay que decidir]**.

**Endpoints** (todos con api-key; escritura exige rol de escritura; listados paginados en base de datos):

| Método y ruta | Rol mínimo | Respuesta |
|---|---|---|
| `GET /cuentas` (`q`, `clase`, `activa`, `aceptaMovimiento`) | LECTURA | página |
| `POST /cuentas`, `PUT /cuentas/{id}`, `PATCH /cuentas/{id}/estado` | ADMIN | 201 / 200 / 200 |
| `POST /plan-cuentas/inicializar` (copia la plantilla) | ADMIN | 202 |
| `GET /ejercicios`, `POST /ejercicios` (crea los 12 periodos) | LECTURA / ADMIN | página / 201 |
| `GET /periodos` (`ejercicio`, `estado`), `PATCH /periodos/{id}/cierre` y `/apertura` | LECTURA / ADMIN | página / 200 |
| `GET /centros-costo`, `POST`, `PUT`, `PATCH .../estado` | LECTURA / OPERADOR | página / 201 / 200 |
| `GET /asientos` (`desde`, `hasta`, `estado`, `origen`, `tipo`, `cuenta`, `q`, `sort`) | LECTURA | página |
| `GET /asientos/{id}` (con líneas) | LECTURA | 200 |
| `POST /asientos` (manual, queda en BORRADOR), `PUT /asientos/{id}` (solo BORRADOR) | OPERADOR | 201 / 200 |
| `POST /asientos/{id}/contabilizar` | ver pregunta 9 | 200 |
| `POST /asientos/{id}/reversar` (motivo obligatorio; crea asiento inverso) | ADMIN | 201 |
| `GET /reportes/libro-diario` (`desde`, `hasta`; paginado por asiento) | LECTURA | página |
| `GET /reportes/libro-mayor` (`cuenta`, `desde`, `hasta`; líneas paginadas + saldo inicial en la respuesta) | LECTURA | página |
| `GET /reportes/balance-comprobacion`, `/estado-resultados`, `/estado-situacion`, `/estado-flujo-efectivo` (`desde`, `hasta`, `nivel`) | LECTURA | agregado, rango máximo 366 días |
| `GET /origenes` (`estado`, `tipoDocumento`, `desde`, `hasta`) | LECTURA | página |
| `POST /origenes/{id}/reprocesar`, `POST /origenes/reprocesar` (lote por estado) | OPERADOR | 202 |
| `GET /conciliacion/discrepancias` (`estado`, `tipo`, `desde`, `hasta`) | LECTURA | página |
| `POST /conciliacion/ejecutar` (`desde`, `hasta`), `PATCH /conciliacion/discrepancias/{id}` (resolver/ignorar con nota) | OPERADOR | 202 / 200 |
| `GET/PUT /reglas-contabilizacion` | LECTURA / ADMIN | página / 200 |

Los reportes agregados (estados financieros) no se paginan porque su tamaño lo acota el plan de cuentas; es el mismo criterio que `7.12` de `ARQUITECTURA.md` para `/reportes/*` de comprobantes (rango máximo de 366 días, `CON-400-...`). **No hay exportación CSV en el servidor** (regla del proyecto): Excel/PDF se generan en el frontend, como hoy hace el sistema viejo con `xlsx`/`jspdf`.

**Eventos que publica** (tópico `facturacion.contabilidad.eventos.v1`, clave = `comprobanteId` o `periodoId`, mismo outbox): `ComprobanteContabilizado` (con `asientoId`, `numero`), `ComprobanteContabilizacionPendiente` (con motivo), `PeriodoCerrado`, `DiscrepanciaDetectada`. Los consumen, opcionalmente, `comprobantes-service` (para mostrar "contabilizado") y los demás servicios contables.

**Frontend** (micros `micro-*` por contexto de negocio, como en `PLAN_FRONTEND.md`): `micro-plan-cuentas`, `micro-asientos-contables`, `micro-periodos-contables`, `micro-reportes-contables`, `micro-conciliacion-contable` (pendientes de contabilizar y discrepancias), `micro-reglas-contabilizacion`.

### 3.4 Servicios de las fases 2 a 4 (nivel de diseño, no de detalle)

Solo nombro tablas y llaves; el detalle se hace al arrancar cada fase.

- **`compras-service`:** `proveedor` (PK `id`, único `(empresa_ruc, identificacion)`), `compra` (PK `id`, único `(empresa_ruc, proveedor_identificacion, numero)`; `clave_acceso`, `cod_sustento` del catálogo del SRI, `fecha_emision`, `fecha_registro`, `estado`, `origen` XML o MANUAL), `compra_impuesto` (base, tarifa, valor por impuesto), `retencion_recibida` (retenciones que nos hacen los clientes, con comprobante y valores), `outbox_event`, `processed_message`. Endpoints `GET/POST /compras`, `POST /compras/cargar-xml` (multipart, como el único REST binario permitido), `GET /proveedores`. Frontend `micro-compras`, `micro-retenciones-recibidas`. Publica `CompraRegistrada`/`CompraAnulada`; consume `ComprobanteContabilizable` de tipo RETENCION y LIQUIDACION_COMPRA para enlazar la retención emitida con la compra que la sustenta (el campo `docSustentoNumero` ya viaja en el comprobante). **Importante:** `comprobantes-service` es solo **emisor** (factura, liquidación, notas, guía, retención); no registra facturas de proveedores. Las compras no tienen hoy dónde vivir en el ecosistema **[Verificado: `TipoComprobante` y `Comprobante.java`]**.
- **`impuestos-service`:** `documento_tributario_local` (réplica de lo necesario de ventas y compras alimentada por eventos), `declaracion` (PK `id`, único `(empresa_ruc, formulario, periodo)`), `declaracion_casillero` (valor y origen por casillero), `casillero_formulario` (catálogo versionado por vigencia, editable sin desplegar), `anexo_ats` (+ detalle). Endpoints `GET/POST /declaraciones`, `GET /anexos/ats`. Frontend `micro-declaraciones-sri`. **No** lee del mayor: el 104 se arma desde documentos (ventas por tarifa, compras con derecho a crédito, retenciones), y el ATS desde documentos con sus códigos. Un cuadre contable-tributario (mayor contra declaración) sería un reporte aparte, no definido aquí.
- **`cartera-service`:** `documento_cartera` (tipo CXC/CXP, documento, vencimiento, saldo), `aplicacion_cobro_pago`, `anticipo`. Consume documentos con pagos a crédito (`pagos[].plazo > 0`).
- **`tesoreria-service`:** `cuenta_bancaria`, `movimiento_bancario`, `conciliacion_bancaria`, `conciliacion_linea` (el sistema viejo concilia a nivel de resumen y marca `conciliado` por movimiento; conviene un emparejamiento línea a línea), `caja_chica`, `movimiento_caja_chica`.
- **`activos-fijos-service`:** `activo_fijo`, `depreciacion_mensual` (única por activo y periodo), `baja_activo`; porcentajes y vidas útiles en catálogo, no en código.
- **`nomina-service`:** `empleado`, `contrato`, `rol_pago`, `rol_pago_linea`, `prestamo`, `prestamo_cuota`, `parametro_laboral` (aporte personal, patronal, fondo de reserva, SBU, con vigencia por fecha).

Cada uno publica su evento contable (por ejemplo `RolPagoAprobado`, `DepreciacionMensualCalculada`, `MovimientoBancarioRegistrado`) con el mismo estilo que el de comprobantes, y `contabilidad-service` solo necesita una regla nueva por tipo.

---

## 4. Estrategia de integración con facturación

### 4.1 Cómo se integra hoy el resto del ecosistema (verificado)

- `ARQUITECTURA.md` sección 1 y 2: comunicación casi 100% por Kafka, cero REST entre servicios en el flujo transaccional, único REST de servicio a servicio es la subida del `.p12` desde el cliente. Los datos de referencia viajan por eventos y se replican en tablas locales (`item_local`, `empresa_local`, `establecimiento_local`, `configuracion_empresa_local`).
- `comprobantes-service` publica en `facturacion.comprobante.eventos.v1` dos shapes (`ComprobanteCreado`, `ComprobanteAutorizado`) distinguibles por `eventType`; orquestador y notificación filtran el suyo (`EventosComprobante.java`, `ComprobanteCreadoEventMessage.java`, `ComprobanteAutorizadoEventMessage.java`).
- Todo mensaje de un comprobante lleva `comprobanteId` como clave (orden por partición). Outbox con relay cada 1 s y un solo publicador por esquema (`pg_try_advisory_xact_lock`); inbox `processed_message` por `eventId`; DLQ por tópico; retención de eventos 7 días y de DLQ 30 días; el outbox purga lo publicado a los 7 días y el inbox a los 30.
- `inventario-service` consume comandos con inbox (`StockCommandConsumer.procesarComando`: `@LogFallosMensajeria`, `@Incoming`, `@WithTransaction`, consulta `esMensajeProcesado(eventId)`, aplica el efecto y guarda la marca en la misma transacción).
- Gestión de acceso y menú en base de datos en `identidad-service` (migración `V11`): tablas `modulo`, `permiso`, `opcion_menu`, `rol`, `rol_permiso`, `usuario_empresa_rol_permiso`.

### 4.2 Comparación de las tres opciones

| Criterio | A. Eventos Kafka con outbox/inbox | B. REST síncrono (facturación llama a contabilidad, o al revés) | C. Base de datos compartida |
|---|---|---|---|
| Disponibilidad | La emisión no depende de contabilidad: si contabilidad cae, los eventos esperan en Kafka | La emisión (o el asiento) falla o se bloquea si el otro cae; hace falta circuit breaker y compensar | Una caída o migración de un lado rompe al otro |
| Consistencia | Eventual, con ventana medible y conciliación | Fuerte solo si hay transacción distribuida (no existe); en la práctica, dos escrituras que pueden divergir | Fuerte en la misma base, pero sin autonomía de servicios |
| Acoplamiento | Contrato de evento versionado; cada lado dueño de su modelo | Contrato REST + disponibilidad + latencia acopladas | Acoplamiento al esquema de tablas: cualquier cambio de columna rompe al otro |
| Alineación con el proyecto | Es el patrón vigente (outbox/inbox, replicas locales) | Contradice "cero REST entre servicios" | Contradice "ninguno lee ni escribe tablas de otro" y los roles por esquema de `7. Base de datos` |
| Reproceso / auditoría | Se puede reproducir el flujo (republicar, DLQ, `earliest`) y auditar el mensaje | Hay que reintentar llamadas; sin historial | Sin historial de qué se contabilizó cuándo |
| Latencia | Segundos (relay 1 s) | Milisegundos | Inmediata |
| Complejidad | Media: hay que diseñar idempotencia, pendientes y conciliación | Baja al inicio, alta al manejar fallos | Baja al inicio, deuda alta |

**Elección: A (eventos Kafka con outbox e inbox), con el estado necesario embebido en el evento** (event-carried state transfer). Justificación:
1. Contabilidad es una **reacción** a un hecho de negocio ya ocurrido y legalmente válido (el SRI autorizó). Facturación no puede deshacer la autorización si contabilidad falla; por tanto no hay decisión que orquestar ni compensación (misma lógica que el correo en `ARQUITECTURA.md` sección 5). Por eso contabilidad **no** se agrega al orquestador, igual que `notificacion-service` actúa directo sobre `ComprobanteAutorizado`.
2. Permite servicios realmente independientes: se puede desplegar, migrar o detener contabilidad sin tocar la emisión.
3. Es el patrón y la infraestructura ya probada del repositorio (relay, inbox, DLQ, purga, `LogFallosMensajeria`).
4. Los costos reales (consistencia eventual y trabajo de conciliación) se gestionan con medidas concretas (4.7), no se ignoran.

Se acepta una **excepción de solo lectura**: en una pantalla de conciliación el usuario puede abrir el comprobante en la consulta de facturación (navegación del frontend, no llamada entre servicios).

### 4.3 Hallazgo: el evento actual no alcanza

`ComprobanteAutorizadoEventMessage` **[Verificado]** lleva: `eventId, comprobanteId, eventType, empresaRuc, claveAcceso, tipoComprobante, compradorCorreo, compradorRazonSocial, empresaRazonSocial, empresaNombreComercial, importeTotal, ridePdfBase64, xmlAutorizado, occurredAt`. Para contabilizar faltan: fecha de emisión, subtotal, descuento, **impuestos por tarifa**, formas de pago y plazos, documento modificado (notas), retenciones y documentos de sustento, identificación del comprador y el ambiente. El XML autorizado sí trae todo, pero hacer que contabilidad lo parsee acopla al formato del SRI y ata cada cambio de ficha técnica a dos servicios. Y, peor, **solo se publica si hay correo del comprador** (`EventosComprobante.tieneCorreo`; `ARQUITECTURA.md` 4.1: "`comprobantes-service` solo publica `ComprobanteAutorizado` si hay `compradorCorreo`"), de modo que una factura a un cliente sin correo jamás llegaría a contabilidad.

Además `Comprobante.anular` (`7.12`) **no genera eventos**: "No devuelve stock ni genera eventos". Contabilidad necesita saber de una anulación.

**Decisión:** `comprobantes-service` publica un evento fiscal propio en un tópico nuevo, en la **misma transacción** que `MARCAR_AUTORIZADO` (y otro en la anulación), sin depender de que haya correo y sin RIDE ni XML (peso pequeño). Un tópico aparte, y no un tercer `eventType` en `facturacion.comprobante.eventos.v1`, evita que orquestador y notificación (cuyos deserializadores asumen sus formas; vi `ComprobanteEventMessageDeserializer` en el orquestador y no verifiqué cómo reacciona ante un `eventType` desconocido) tengan que tolerar un shape nuevo, y permite dar a este tópico su propia retención.

### 4.4 Contratos de eventos

**Tópico** `facturacion.comprobante.contable.eventos.v1` (+ `.dlq`). Productor: `comprobantes-service` por outbox. Clave: `comprobanteId`. Consumidores iniciales (cada uno con su `group.id`): `contabilidad-service` (`contabilidad-comprobantes`), y en fase 2 `impuestos-service` y `cartera-service`. Retención del tópico: mayor que los 7 días del resto (propuesta 30 días, `[Supuesto]`, decisión de infraestructura) para soportar caídas largas de contabilidad.

**Tipos de evento** (`eventType`): `ComprobanteContabilizable` (el SRI autorizó) y `ComprobanteAnulado`. Ambos llevan la **foto completa** del comprobante, para que cada uno sea autosuficiente y el orden de llegada entre ellos no importe.

```json
{
  "schemaVersion": 1,
  "eventId": "uuid",
  "eventType": "ComprobanteContabilizable",
  "version": 1,
  "occurredAt": "2026-12-06T15:04:05Z",
  "empresaRuc": "1790012345001",
  "comprobanteId": "uuid",
  "tipoComprobante": "FACTURA",
  "codigoTipoComprobante": "01",
  "establecimiento": "001",
  "puntoEmision": "002",
  "secuencial": "000000123",
  "claveAcceso": "49 dígitos",
  "numeroAutorizacion": "49 dígitos",
  "ambiente": "PRODUCCION",
  "fechaEmision": "2026-12-05",
  "fechaAutorizacion": "2026-12-05T20:10:11Z",
  "moneda": "USD",
  "comprador": { "tipoIdentificacion": "04", "identificacion": "0990011223001", "razonSocial": "..." },
  "subtotalSinImpuestos": 100.00,
  "totalDescuento": 5.00,
  "importeTotal": 117.00,
  "impuestos": [
    { "codigo": "2", "codigoPorcentaje": "4", "tarifa": 15.00, "baseImponible": 100.00, "valor": 15.00 }
  ],
  "pagos": [ { "formaPago": "20", "total": 117.00, "plazo": 30, "unidadTiempo": "Dias" } ],
  "docModificado": null,
  "motivo": null,
  "documentosSustento": [],
  "detalles": [
    { "itemId": "uuid|null", "codigoPrincipal": "A1", "cantidad": 2.000000, "precioUnitario": 50.000000, "descuento": 0.00,
      "impuestos": [ { "codigo": "2", "codigoPorcentaje": "4", "tarifa": 15.00, "baseImponible": 100.00, "valor": 15.00 } ] }
  ]
}
```

- Los nombres siguen `Comprobante.java`/`Impuesto.java`/`Pago`/`DocumentoSustento.java` (campos reales: `tarifa`, `baseImponible`, `valor`, `codigoRetencion`, `docSustentoCodigo`, `docSustentoNumero`, `docSustentoFecha`, `docModificadoTipo/Numero/Fecha`, `motivo`). El código de porcentaje de IVA de ejemplo (`"4"`) es ilustrativo: el valor sale del catálogo del SRI vigente.
- Para `NOTA_CREDITO` / `NOTA_DEBITO` se llena `docModificado {tipo, numero, fecha}` y `motivo`. Para `RETENCION` se llena `documentosSustento[]` con sus `retenciones[]` (código de impuesto, código de retención, base, porcentaje, valor). Para `LIQUIDACION_COMPRA` el "comprador" del esquema es el proveedor sin RUC. `GUIA_REMISION` **no se publica** (no tiene efecto contable; si el dueño lo pide por inventario, es otro evento).
- `ComprobanteAnulado` repite el mismo cuerpo con `version = 2`, `motivoAnulacion` y `anuladoEn`.
- **Versionado:** `schemaVersion` es entero; cambios compatibles (campos opcionales nuevos) no suben el tópico; un cambio incompatible se publica en `...contable.eventos.v2` con doble publicación durante la migración. Los consumidores ignoran campos desconocidos (`@JsonIgnoreProperties`) y rechazan una `schemaVersion` mayor a la que conocen enviándola a pendientes, no a la DLQ.
- **Ambiente:** se publican PRUEBAS y PRODUCCION con el campo `ambiente`; contabilidad solo contabiliza `PRODUCCION` salvo que la empresa lo habilite (pregunta 5). Así se puede ensayar el flujo completo sin ensuciar los libros.
- **Datos personales:** el evento lleva identificación y razón social del comprador porque contabilidad la necesita (terceros, ATS). No lleva correo ni dirección. Contabilidad no registra esos datos en logs (regla de `CLAUDE.md`), solo `comprobanteId`/`claveAcceso`.

**Totales de control** (tópico `facturacion.comprobante.contable.eventos.v1`, `eventType = ControlComprobantes`, clave `empresaRuc`): cada día (corte en hora de Ecuador) y por empresa, `comprobantes-service` publica por `(fecha de emisión, tipoComprobante, ambiente)`: `cantidad`, `subtotalSinImpuestos`, `importeTotal` y el resumen por `(codigo, codigoPorcentaje)` de base y valor, contando solo `AUTORIZADO`/`NOTIFICADO` (y aparte los `ANULADO`). Es el mismo cálculo que ya hace el reporte `impuestos` de facturación (`7.12`).

**Comando de republicación** (tópico `facturacion.comprobante.contable.comandos.v1`, productor `contabilidad-service`, consumidor `comprobantes-service`): `REPUBLICAR_CONTABLE { empresaRuc, desde, hasta | comprobanteIds[], motivo }`. `comprobantes-service` vuelve a armar los eventos desde su base y los deja en el outbox **con `eventId` nuevo**.

**Contabilidad → facturación (opcional, fase 1.5):** `ComprobanteContabilizado { comprobanteId, empresaRuc, asientoNumero, contabilizadoEn }` en `facturacion.contabilidad.eventos.v1`; `comprobantes-service` guarda `contabilizado_en` para mostrarlo y para detectar "autorizado hace más de N minutos y sin acuse".

### 4.5 Qué asiento nace de cada evento (reglas semilla, a validar con un contador)

Las cuentas son las que la empresa elija en `regla_contabilizacion_linea`; aquí se muestran los **conceptos**.

| Documento / evento | Debe | Haber | Nota |
|---|---|---|---|
| Factura autorizada | CXC clientes (si hay plazo) o caja/banco según forma de pago; descuentos sobre ventas | Ventas por tarifa; IVA por pagar | Costo de ventas (Fase 2, ver 4.8) |
| Nota de crédito autorizada | Devolución/descuento en ventas; IVA por pagar | CXC clientes (o devolución al cliente) | Se enlaza al documento modificado, no depende de que su factura haya llegado |
| Nota de débito autorizada | CXC clientes | Ventas u otros ingresos; IVA por pagar | |
| Comprobante anulado | Asiento inverso del original (línea por línea) | | Con la fecha del evento de anulación o la del original según decida el dueño (pregunta 6) |
| Liquidación de compra autorizada | Gasto o inventario; IVA crédito tributario | CXP proveedor; retenciones por pagar | |
| Retención emitida autorizada | CXP proveedor | Retención renta por pagar; retención IVA por pagar | La compra que la sustenta se registra en `compras-service` con su CXP bruto, y la retención lo disminuye; separa los dos hechos (el sistema viejo los mezclaba en un asiento con CXP neto) |
| Compra registrada (Fase 2) | Gasto / inventario; IVA compras | CXP proveedor | |
| Guía de remisión | — | — | Sin asiento |

El sistema viejo contabiliza al emitir (incluso antes de que el SRI autorice, caso NC). **Aquí solo se contabiliza al estado `AUTORIZADO`**, que es el momento en que el documento existe legalmente.

### 4.6 Idempotencia, orden y reintentos

**Idempotencia en dos capas:**
1. **Técnica:** inbox `processed_message` por `eventId` (patrón de `StockCommandConsumer`): una redelivery del mismo mensaje no se reaplica.
2. **De negocio:** `origen_contable` con **único `(empresa_ruc, documento_id, evento)`**. Un evento republicado (con `eventId` nuevo) o una reaparición por un bug del productor encuentra la fila y no crea otro asiento. El asiento solo se crea cuando la fila `origen_contable` pasa a `CONTABILIZADO`, todo en una transacción corta.

**Orden:**
- La clave `comprobanteId` garantiza orden entre eventos del mismo comprobante (autorizado, luego anulado).
- No hay orden entre comprobantes distintos (otra partición); **el diseño no lo necesita**: cada evento es una foto autosuficiente, el número de asiento se asigna al contabilizar (no depende del orden de llegada), el periodo depende de `fechaEmision` y no de la hora de llegada, y una nota de crédito no requiere que su factura ya esté contabilizada.
- Si llega `ComprobanteAnulado` sin haber visto el `ComprobanteContabilizable` (mensaje perdido), se aplica primero el asiento original y luego su reverso desde la foto del evento de anulación; ambos quedan trazados.

**Reintentos y errores:**
- **Falla técnica** (base de datos caída, timeout): excepción sin atrapar; `failure-strategy=dead-letter-queue` y reintento por reproceso, igual que el resto. Hoy la DLQ **no tiene alerta ni herramienta de reproceso** (`ARQUITECTURA.md` 4.1 y 6.5, "Pendientes conocidos"); contabilidad no debería arrancar a producción sin esa alerta (es parte de la Fase 0).
- **Falla de negocio** (falta una cuenta en la regla, periodo cerrado, desbalance, schemaVersion desconocida): **no es un error de Kafka**. Se guarda `origen_contable` con estado `PENDIENTE_REGLA`, `PENDIENTE_PERIODO` o `ESPERA_AUTORIZACION` y motivo, se marca el mensaje como procesado en el inbox y se devuelve un `ResultadoEvento` registrado con `LogCodificado`. El usuario lo ve en `micro-conciliacion-contable`, corrige la causa y pulsa reprocesar. Evita el bucle de DLQ para algo que un humano debe resolver.
- Un evento de una empresa sin contabilidad activada o con fecha anterior a su `fecha_inicio_contabilidad` se guarda como `OMITIDO` (visible y reprocesable), no se descarta en silencio **[Supuesto: campo de configuración por empresa a definir]**.

### 4.7 Si contabilidad está caída, reprocesos y conciliación

**Contabilidad caída.**
- La emisión no se afecta: el evento fiscal ya está en el outbox de comprobantes (misma transacción que `MARCAR_AUTORIZADO`) y luego en Kafka.
- Al volver, el grupo de consumidores sigue desde su último offset confirmado (`enable.auto.commit=false`, `auto.offset.reset=earliest` para un grupo nuevo) y se pone al día en orden por partición.
- **Límite:** la retención de eventos es 7 días en el resto de tópicos y el outbox se purga a los 7 días de publicado. Si contabilidad estuviera caída más que la retención del tópico, hay mensajes que ya no están. Por eso (a) el tópico fiscal tendrá retención mayor y (b) existen los totales de control y el comando `REPUBLICAR_CONTABLE`, que **reconstruyen** lo que falte desde la base de comprobantes (la fuente de verdad), no desde Kafka.
- Si el outbox de comprobantes no puede publicar (broker caído), el relay reintenta cada ciclo; la emisión sigue.

**Reprocesos (tres niveles):**
1. `POST /origenes/{id}/reprocesar` y el lote por estado: aplica de nuevo un `origen_contable` pendiente con las reglas actuales.
2. `REPUBLICAR_CONTABLE`: vuelve a pedir a facturación los eventos de un rango o de ids concretos (caso de mensajes perdidos o de **carga inicial histórica**: empresas que ya emitieron antes de existir contabilidad). La clave natural evita duplicados.
3. Reversar y recontabilizar: si una regla estaba mal y ya hay asientos `CONTABILIZADO`, no se edita el asiento: se reversa (queda traza) y se recontabiliza con la regla correcta.

**Qué es la consistencia eventual aquí, en una línea.** Entre el instante en que el SRI autoriza una factura y el instante en que existe su asiento hay un intervalo (normalmente segundos) en el que los dos sistemas "dicen cosas distintas" y eso es normal y esperado; la garantía es que **terminan iguales**, y el trabajo del diseño es acotar ese intervalo y detectar si no termina. Una **discrepancia** es lo que sigue siendo distinto pasado el plazo de tolerancia (`contabilidad.conciliacion.tolerancia`, propuesta 15 minutos, configurable) o lo que nunca debería diferir.

**Cómo se detecta (cuatro controles):**
1. **Por documento, en contabilidad:** cada `origen_contable` conserva `importe_origen`; si el asiento enlazado suma otro importe en sus cuentas de contrapartida → `IMPORTE_DISTINTO`. Un asiento con `origen = FACTURACION` sin fila de origen → `ASIENTO_SIN_COMPROBANTE`. Dos asientos para el mismo origen (no debería ocurrir por el índice único; se vigila por si se desactiva) → `DUPLICADO`.
2. **Por totales de control:** con el evento `ControlComprobantes` diario, contabilidad compara por `(fecha, tipo, ambiente)` cantidad, subtotal, total y base/valor por impuesto contra su propio agregado de `origen_contable`. Si difieren, `TOTALES_DISTINTOS` y baja al detalle: los comprobantes que facturación cuenta y contabilidad no (`SIN_ASIENTO`), con el comando `REPUBLICAR_CONTABLE` como solución en un clic.
3. **Por antigüedad de pendientes:** métrica y alerta sobre `origen_contable` en estado pendiente con más antigüedad que la tolerancia, y sobre el tamaño de la DLQ del tópico fiscal (alerta que hoy no existe en el ecosistema).
4. **Desde facturación (si se implementa el acuse 1.5):** comprobantes `AUTORIZADO`/`NOTIFICADO` sin `contabilizado_en` pasado el plazo.

Se corre automáticamente (job `@Scheduled` con las convenciones de `ReenvioNotificacionesJob`: una ejecución a la vez, lotes, una transacción corta por empresa) y bajo demanda con `POST /conciliacion/ejecutar`. Cada discrepancia queda en `discrepancia_conciliacion` con estado y quién la resolvió.

**Cobertura de casos pedidos:** comprobante AUTORIZADO → asiento; ANULADO → asiento inverso; NOTA DE CRÉDITO → asiento propio con referencia al original; compras → `CompraRegistrada` (Fase 2) y retención emitida → ver 4.5. Para NO_AUTORIZADO, rechazado o firma fallida **no hay asiento** (no existen legalmente).

### 4.8 Integración con inventario

`inventario-service` ya conoce costo promedio y movimientos de kárdex (reporte `/reportes/valoracion`, `7.12`). Para el costo de ventas, contabilidad necesita el **costo** de lo que salió, no solo la cantidad. No verifiqué qué lleva hoy `StockEventMessage` (`StockConfirmado`); **[Supuesto]** que no incluye costo. Propuesta de Fase 2: `inventario-service` publica `MovimientoKardexRegistrado { empresaRuc, itemId, tipo, cantidad, costoUnitario, costoTotal, referenciaComprobanteId, fecha }` en un tópico propio, y la regla de costo de ventas (`Dr Costo de ventas / Cr Inventario`) se dispara con él. Mientras tanto, el MVP contabiliza ingresos e impuestos y deja costo de ventas fuera, explícitamente (pregunta 4).

### 4.9 Cambios necesarios en facturación (Fase 0)

1. Evento `ComprobanteContabilizable` en el outbox, publicado en la transacción de `MARCAR_AUTORIZADO`, sin depender del correo.
2. Evento `ComprobanteAnulado` en `Comprobante.anular`/`ComprobanteService` (hoy sin evento).
3. Job y evento `ControlComprobantes` diarios.
4. Consumidor de `REPUBLICAR_CONTABLE` (con `@LogFallosMensajeria`, inbox, `ResultadoComando`).
5. Tópicos nuevos en `facturacion-topic-init`, con retención propia.
6. Actualizar `ARQUITECTURA.md` (en presente, sin historial), `CATALOGO_ERRORES.md` y `mensajes.properties` si se agregan errores.
7. Pruebas `testDeberia...` para cada evento (contenido, que se publique sin correo, que no salga para guías de remisión).
8. Alerta sobre el tamaño de las `.dlq` (hoy ausente).

Todos son aditivos y compatibles hacia atrás: ningún consumidor actual se ve afectado.

**Estado (2026-12-09):** los puntos 1 a 7 están hechos en `comprobantes-service` (ver `ARQUITECTURA.md`, 6.7) con pruebas unitarias; falta correrlos contra Kafka y Postgres reales. El punto 8 ya existía: la alerta `MensajesEnDlq` de `observabilidad/prometheus/reglas/alertas.yml` cubre todo `*.dlq`, también los nuevos. Los tópicos nuevos están en `docker-compose.yml`; en Kubernetes hay que agregarlos en el repo `facturacion-despliegue`. Decisiones al implementar: el evento de control usa como clave del outbox un UUID estable derivado del RUC; `REPUBLICAR_CONTABLE` atiende hasta 5000 comprobantes por comando y rechaza el resto; una anulación republicada sale solo como `ComprobanteAnulado` (ya lleva la foto completa).

---

## 5. Seguridad y multiempresa reutilizando identidad

**Autenticación y tenant.** Cada servicio contable usa `ApiKeyAuthFilter`, `JwtVerificador` y `TokenPrincipal` de `facturacion-commons`: JWT Ed25519 emitido por `identidad-service`, verificado localmente con la llave pública, `ruc` único por token, revocación por el tópico compactado `facturacion.apikey.revocaciones.v1`. Todo recurso se resuelve contra el `ruc` del token (`exigirEmpresa`); un recurso de otra empresa responde 404 y pedir el RUC de otra empresa en un listado, 403. Las llaves de negocio son `empresa_ruc`, no un `empresa_id` interno: así no se replica la tabla de empresas ni se acopla a `firma-electronica-service` (la réplica de empresas que ya tiene `identidad` es suficiente para validar).

**Diferencias con el sistema viejo (que se corrigen por construcción):**
- Se acabó el secreto HS256 compartido con valor por defecto, las cabeceras `x-empresa-id` y el `console.log` del token.
- Los roles son **por empresa** (`usuario_empresa_rol`), no globales por usuario.
- No hay planes/cuotas ni intersección rol ∩ plan (pregunta 12).

**Roles y permisos.** Hoy el rol del JWT es exactamente uno de `ADMIN | OPERADOR | LECTURA` y `JwtVerificador` rechaza cualquier otro valor. El menú y los permisos finos (`<modulo>:access|read|write`) salen de la base de datos de identidad (migración `V11`), y el backend "vuelve a validar" por rol. Propuesta de mapeo mínimo para contabilidad:

| Acción | LECTURA | OPERADOR | ADMIN |
|---|:-:|:-:|:-:|
| Ver plan, asientos, libros, reportes, conciliación | sí | sí | sí |
| Crear/editar asiento manual en borrador, reprocesar pendientes, resolver discrepancias | | sí | sí |
| Contabilizar un asiento manual | | ver pregunta 9 | sí |
| Reversar asiento, cerrar o abrir periodo, editar plan de cuentas y reglas | | | sí |

**Limitación a resolver:** la contabilidad real suele pedir **separación de funciones** (el que registra no contabiliza; el auditor ve todo y no toca nada) y roles propios (`CONTADOR`, `AUDITOR`). Con solo tres roles en el token eso no se puede expresar. Dos caminos, a decidir con el dueño (pregunta 9): (a) ampliar los roles de `commons` y de `identidad` (afecta a todos los servicios y a la validación del JWT); (b) agregar un claim `permisos` o consultar los permisos efectivos de `usuarios/me/menu`, manteniendo los tres roles como base.

**Menú y frontend.** Cada micro nuevo es un `modulo` en la tabla `modulo` de identidad con sus tres `permiso` (`access`, `read`, `write`) y sus `opcion_menu`; las asignaciones a roles van en `rol_permiso`. **No se edita `V11`** (regla de migraciones aplicadas): se agrega una migración nueva en `identidad-service` (por ejemplo `V12__modulos_contables.sql`, el número exacto depende de la última existente) con `COMMENT ON` en lo que cree. La URL de cada micro sigue en `mfes.json` del shell. Los módulos propuestos: `plan-cuentas`, `asientos-contables`, `periodos-contables`, `reportes-contables`, `conciliacion-contable`, `reglas-contabilizacion`.

**Consumo de eventos y actor.** Un asiento automático no tiene usuario: se registra `creado_por = SISTEMA` con el `eventId`, y la bitácora conserva quién reprocesó o resolvió.

**Auditoría.** En lugar de triggers genéricos con `set_config`, el servicio guarda en el propio asiento `creado_por_usuario_id`, `contabilizado_en`, `reversado_por`, y registra con `LogCodificado` solo ids (nunca RUC completo, razón social ni correos, según `CLAUDE.md`). Todo cambio de plan de cuentas, regla o periodo lleva `actualizado_por_usuario_id` y `actualizado_en`. Una bitácora append-only (`bitacora_contable`) para cierre/apertura de periodos y reversos es recomendable **[Supuesto]**.

**Aislamiento de datos.** Como en el resto del ecosistema, el esquema `contabilidad` tiene su propio rol de Postgres sin permisos fuera de él. Para el mayor se recomienda además un `CHECK`/trigger que impida actualizar o borrar asientos contabilizados, y revisar con el equipo de plataforma si se quiere `ROW LEVEL SECURITY` por `empresa_ruc` como defensa en profundidad (el sistema viejo no la tiene).

---

## 6. Fases de construcción, alcance mínimo viable y riesgos

| Fase | Contenido | Resultado verificable | Tamaño (relativo) |
|---|---|---|---|
| **0. Preparar facturación** | Sección 4.9: evento fiscal, evento de anulación, control diario, comando de republicación, tópicos, alerta de DLQ | Un comprobante autorizado sin correo produce el evento; se republica un rango | M |
| **1. MVP contabilidad** | `contabilidad-service`: plan de cuentas (plantilla), ejercicios/periodos con cierre, asientos manuales con reverso, contabilización automática de FACTURA, NOTA_CREDITO, NOTA_DEBITO y anulaciones, reglas editables, libro diario, libro mayor, balance de comprobación, estado de resultados y estado de situación, pendientes y reproceso, conciliación por documento y por totales. Micros: plan de cuentas, asientos, periodos, reportes, conciliación, reglas. Migración de menú en identidad | Toda factura autorizada de PRODUCCION tiene su asiento y el balance de comprobación cuadra; una discrepancia provocada a propósito se detecta y se repara con republicación | L |
| **2. Compras, retenciones e impuestos** | `compras-service` (carga XML, proveedor, CXP bruto), contabilización de retención emitida y liquidación de compra, costo de ventas desde inventario, `impuestos-service` con 104 en borrador y reescritura del ATS contra la ficha vigente | Cuadre ventas/compras/retenciones por periodo contra el mayor | L |
| **3. Cartera y tesorería** | `cartera-service` (CXC/CXP, antigüedad, anticipos, cobros), `tesoreria-service` (bancos, caja chica, conciliación bancaria) | Antigüedad de saldos cuadra con la cuenta de control del mayor | L |
| **4. Activos y nómina** | `activos-fijos-service`, `nomina-service` y su contabilización; cierre anual real (asiento de cierre y apertura) | Rol de pagos y depreciación mensual contabilizados | L |

**Alcance mínimo viable.** Fase 0 + Fase 1, con costo de ventas fuera y sin cartera. Es el recorte que demuestra el modelo completo (evento → regla → asiento → reporte → conciliación) y permite validar con un contador antes de invertir en las fases siguientes. Para la salida a producción de la Fase 1 se exige: alerta de DLQ, conciliación automática encendida, y revisión de las reglas semilla por un contador.

**Riesgos principales y mitigación.**

| Riesgo | Mitigación |
|---|---|
| Que el evento fiscal quede corto o cambie (campos nuevos del SRI) | `schemaVersion`, campos opcionales, revisión conjunta del contrato antes de la Fase 1 |
| Reglas de contabilización mal parametradas generan asientos erróneos a escala | Reglas plantilla revisadas por un contador, estado `PENDIENTE_REGLA` en vez de adivinar cuentas, reverso y recontabilización trazables |
| Cambio de tarifas de IVA o de códigos de retención | Reglas por `(codigo, codigoPorcentaje)` y catálogos en base, nunca en código |
| Pérdida de mensajes por caída larga de contabilidad | Retención mayor en el tópico fiscal, totales de control, `REPUBLICAR_CONTABLE` desde la fuente de verdad |
| Duplicados por reentregas o republicaciones | Inbox por `eventId` + único `(empresa_ruc, documento_id, evento)` |
| Documentos autorizados con fecha en un periodo ya cerrado | Estado `PENDIENTE_PERIODO` con decisión explícita (reabrir o contabilizar en el periodo actual con nota) |
| Historia previa (empresas que ya emitieron) | `fecha_inicio_contabilidad` por empresa y carga inicial por republicación; saldos iniciales como asiento de apertura |
| Normativa tributaria (ATS, 103/104) | Fase 2 con casilleros y anexos versionados en catálogo, y validación contra la ficha técnica del SRI vigente; este análisis **no** leyó la ficha del ATS |
| Alcance de nómina (IESS, décimos, utilidades, fondos de reserva) es amplio y cambia por año | Última fase, parámetros laborales con vigencia por fecha, revisión con un laboralista |
| Roles insuficientes para separación de funciones | Decisión previa a la Fase 1 (pregunta 9) |
| Mismo contenedor de Postgres para todos los servicios | Ya es una decisión del ecosistema (rol por esquema); vigilar conexiones por servicio (hay `10.4` de pooler en `ARQUITECTURA.md`) |
| Equipo pequeño y 7 servicios nuevos | Empezar con un servicio; las fases 2-4 pueden ser módulos y separarse más tarde |
| Costo de mantener un duplicado de reglas fiscales entre `comprobantes` e `impuestos` | `impuestos-service` reutiliza los catálogos publicados por eventos, no copia reglas |

---

## 7. Preguntas abiertas para el dueño del producto

1. **Alcance real.** ¿Se busca contabilidad completa (mayor, estados, cierres), o solo contabilizar ventas y emitir declaraciones? Cambia el orden de las fases.
2. **Quién usa el sistema.** ¿Las mismas empresas que emiten comprobantes con el sistema, o también estudios contables que llevan la contabilidad de clientes que emiten en otro sistema? Si es lo segundo, los comprobantes de venta deberían poder cargarse (XML) en vez de llegar por evento.
3. **Plan de cuentas.** ¿Se usa el de la Superintendencia de Compañías (u otro oficial) como plantilla única, o cada empresa trae el suyo? ¿Quién valida las reglas semilla?
4. **Costo de ventas.** ¿Se contabiliza en el MVP (requiere costos de inventario), o se difiere? ¿Qué método de costeo (promedio ponderado, como en el kárdex del sistema viejo)?
5. **PRUEBAS vs PRODUCCION.** ¿Se contabiliza algo del ambiente de pruebas (por ejemplo para capacitación)? Propuesta: no por defecto.
6. **Anulaciones.** Un comprobante autorizado anulado localmente (hoy sin anulación ante el SRI automatizada): ¿el reverso lleva la fecha del original o la de la anulación? ¿Qué pasa si el periodo del original está cerrado?
7. **Fecha contable.** ¿Es la fecha de emisión o la de autorización? (Pueden caer en meses distintos.) Propuesta: la de emisión.
8. **Cobro en el mismo acto.** Una factura con pago inmediato, ¿debita caja/banco directo o siempre CXC y luego un cobro? Condiciona si la cartera entra antes.
9. **Roles y separación de funciones.** ¿Hace falta `CONTADOR`/`AUDITOR`, y que quien registra no pueda contabilizar? Esto exige tocar `commons` e `identidad` (sección 5).
10. **Historia.** ¿Se contabilizan comprobantes anteriores a la puesta en marcha de contabilidad? ¿Desde qué fecha por empresa y con qué saldos iniciales?
11. **Compras.** ¿Cómo entran las facturas de proveedores: XML cargado a mano (recomendado), integración con el portal del SRI (el sistema viejo tiene un robot con `playwright`, que no recomiendo portar), o digitación?
12. **Planes y cuotas.** El sistema viejo tiene planes de suscripción con permisos por plan y cuotas de comprobantes. ¿Se quiere eso en el nuevo ecosistema? No existe hoy en facturación.
13. **Multiestablecimiento y centros de costo.** ¿Un centro de costo equivale a un establecimiento o es una dimensión independiente (departamento, proyecto)?
14. **Declaraciones.** ¿Basta con generar los anexos y formularios para subirlos al SRI, o se espera presentarlos desde el sistema? ¿Qué formularios son prioridad (103, 104, ATS, anexos de relación de dependencia, otros)?
15. **Nivel de servicio.** ¿Qué retraso entre autorización y asiento es aceptable? (Fija la tolerancia de conciliación, hoy propuesta en 15 minutos.)
16. **Retención de datos y auditoría.** ¿Cuántos años deben conservarse libros y asientos? (Condiciona retención en base y archivos.)
17. **Exportaciones.** ¿Se necesita algo que el cliente no pueda generar (Excel/PDF desde el navegador), como libros electrónicos firmados o entrega a auditoría? Recordar que el proyecto no genera CSV en servidor.

---

## 8. Resumen de lo que verifiqué y lo que no

**Verificado leyendo código o esquema:** todo lo marcado **[Verificado]**: stack, módulos, tablas del archivo de esquema, divergencias esquema/código, flujo y cuentas de los asientos de NC, ND, compras, bancos, inventario y préstamos, ausencia de asiento en facturas de venta, simulación del cierre, numeración sin bloqueo, ATS simplificado y valores fijos, formulario 104 sin cálculo, módulo `reportes` en memoria, seguridad de JWT y cabeceras, roles globales por usuario, cero pruebas; y del lado de facturación, el contenido real de `ComprobanteAutorizadoEventMessage` y `ComprobanteCreadoEventMessage`, la condición de correo para publicar, la anulación sin eventos, los tópicos y garantías de Kafka, el modelo de identidad/menú (por `ARQUITECTURA.md` y la cabecera de la migración `V11` de identidad), `TipoComprobante` y los campos de `Comprobante`, `Impuesto`, `DocumentoSustento`.

**No verificado / supuestos principales:** el esquema real de la base de datos del sistema viejo (solo los archivos); cálculo de nómina, conciliación bancaria, cartera y depreciación más allá de lo señalado; la ficha técnica vigente del ATS y de los formularios 103/104; qué lleva `StockEventMessage`; cómo reacciona el deserializador del orquestador ante tipos de evento nuevos en el tópico existente (por eso propongo tópico aparte); los puertos, prefijos de log y valores de retención propuestos; que el equipo y la infraestructura puedan operar más servicios; todas las reglas contables de la tabla 4.5, que son conceptuales y necesitan validación de un contador.
