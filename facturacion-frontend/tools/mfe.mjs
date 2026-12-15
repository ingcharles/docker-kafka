#!/usr/bin/env node
// Generador de microfrontends Angular: 1 shell + N micros + librería comun, con capas, pruebas, lint y despliegue.
//
//   node mfe.mjs init <carpeta> [--shell <nombre>] [--micro <modulo> ...] [--angular-version 22] [--idioma es-EC]
//   node mfe.mjs add <modulo>                 (desde dentro de un proyecto creado con init)
//   node mfe.mjs install                      (instala comun y todas las apps con npm ci)
//   node mfe.mjs ejecutar <script>            (npm run <script> en comun y en cada app: lint, test, build, auditar)
//
// Nombres: el shell vive en shell-<nombre> y cada micro en micro-<modulo> (también es su etiqueta <micro-modulo>).
// La ruta del shell es el módulo: /<modulo>/<pantalla>. Contrato: references/contrato.md.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CONFIG = 'mfe.config.json';
const ANGULAR_MINIMO = 22;
const ANGULAR_POR_DEFECTO = '22';
const IDIOMA_POR_DEFECTO = 'es-EC';
const SHELL_POR_DEFECTO = 'principal';
const PUERTO_SHELL = 4200;
const PUERTO_API_EJEMPLO = 4000;
const COBERTURA_MINIMA = 80;
// Presupuesto de estilos por componente. Con Shadow DOM el componente raíz de cada app lleva toda su hoja general (la de
// ui más la propia), así que el límite de 4 kB que trae Angular mide la hoja completa y no un componente suelto.
const PRESUPUESTO_ESTILO_HOJA_GENERAL = { aviso: '12kB', error: '16kB' };
const NOMBRE_VALIDO = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const PREFIJOS_RESERVADOS = ['micro-', 'shell-'];

const morir = (mensaje) => { console.error(`\n✖ ${mensaje}\n`); process.exit(1); };
const decir = (mensaje) => console.log(mensaje);
const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const escribirJson = (ruta, objeto) => writeFileSync(ruta, JSON.stringify(objeto, null, 2) + '\n');
const capitalizar = (texto) => texto.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
const variableUrlMicro = (modulo) => `URL_MICRO_${modulo.toUpperCase().replace(/-/g, '_')}`;

const carpetaPlantillas = () =>
  [join(AQUI, 'templates'), join(AQUI, '..', 'assets', 'templates')].find(existsSync) ?? morir('No encuentro la carpeta de plantillas.');

function ejecutar(comando, cwd, etiqueta = comando) {
  return new Promise((ok, ko) => {
    const proceso = spawn(comando, { cwd, shell: true, env: { ...process.env, CI: '1', NG_CLI_ANALYTICS: 'false' } });
    let salida = '';
    proceso.stdout.on('data', (d) => (salida += d));
    proceso.stderr.on('data', (d) => (salida += d));
    proceso.on('error', ko);
    proceso.on('close', (codigo) =>
      codigo === 0 ? ok(salida) : ko(new Error(`"${etiqueta}" falló (código ${codigo}):\n${salida.split('\n').slice(-30).join('\n')}`)));
  });
}

// npm install con reintento (algunas versiones de npm fallan con dependencias opcionales, "edgesOut").
// Sin auditoría en la instalación: en redes con proxy la consulta se queda colgada. Se audita aparte (npm run auditar).
async function instalar(argumentos, cwd, etiqueta) {
  const comando = `npm install ${argumentos} --no-audit --no-fund`.replace(/\s+/g, ' ');
  try {
    return await ejecutar(comando, cwd, etiqueta);
  } catch (e) {
    if (/edgesOut|ERESOLVE/.test(e.message)) return ejecutar(`${comando} --legacy-peer-deps`, cwd, `${etiqueta} (reintento)`);
    throw e;
  }
}

function versionInstalada(carpetaApp, paquete) {
  return leerJson(join(carpetaApp, 'node_modules', ...paquete.split('/'), 'package.json')).version;
}

/** Factor II: package.json con la versión exacta instalada (sin ^ ni ~); el package-lock.json se versiona. */
function fijarVersiones(carpetaApp) {
  const ruta = join(carpetaApp, 'package.json');
  const pkg = leerJson(ruta);
  for (const seccion of ['dependencies', 'devDependencies']) {
    for (const [nombre, version] of Object.entries(pkg[seccion] ?? {})) {
      if (version.startsWith('file:')) continue;
      pkg[seccion][nombre] = versionInstalada(carpetaApp, nombre);
    }
  }
  escribirJson(ruta, pkg);
}

function reemplazarVariables(texto, variables) {
  return Object.entries(variables).reduce((t, [clave, valor]) => t.replaceAll(`__${clave}__`, valor), texto);
}

function escribirConVariables(origen, destino, variables) {
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, reemplazarVariables(readFileSync(origen, 'utf8'), variables));
}

function copiarPlantilla(tipo, destino, variables) {
  const origen = join(carpetaPlantillas(), tipo);
  const recorrer = (relativa) => {
    for (const e of readdirSync(join(origen, relativa), { withFileTypes: true })) {
      const r = join(relativa, e.name);
      if (e.isDirectory()) recorrer(r);
      else escribirConVariables(join(origen, r), join(destino, r), variables);
    }
  };
  recorrer('');
}

function leerArgumentos(argv) {
  const posicionales = [];
  const opciones = { micro: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { posicionales.push(a); continue; }
    const clave = a.slice(2);
    const valor = argv[++i];
    if (valor === undefined) morir(`Falta el valor de --${clave}`);
    if (clave === 'micro') opciones.micro.push(valor); else opciones[clave] = valor;
  }
  return { posicionales, opciones };
}

function validarNombre(nombre, que) {
  const limpio = String(nombre ?? '').replace(/:angular$/, '');
  if (limpio.includes(':')) morir(`"${nombre}": este generador crea solo apps Angular (para React o Vue usa el skill microfrontend-scaffold).`);
  if (PREFIJOS_RESERVADOS.some((p) => limpio.startsWith(p)))
    morir(`"${limpio}": no pongas el prefijo, el generador lo agrega (shell-<nombre>, micro-<modulo>).`);
  if (!NOMBRE_VALIDO.test(limpio))
    morir(`Nombre de ${que} inválido "${nombre}": minúsculas, números y guiones (ej. emision-comprobantes).`);
  return limpio;
}

const crearMicro = (modulo, puerto) => ({ name: modulo, dir: `micro-${modulo}`, tag: `micro-${modulo}`, port: puerto });

function buscarRaiz(inicio = process.cwd()) {
  let d = inicio;
  for (;;) {
    if (existsSync(join(d, CONFIG))) return d;
    const arriba = dirname(d);
    if (arriba === d) return null;
    d = arriba;
  }
}

// ---------- comun ----------

async function crearComun(raiz, cfg, versiones) {
  const carpeta = join(raiz, 'comun');
  copiarPlantilla('comun', carpeta, { PROJECT: cfg.name });
  writeFileSync(join(carpeta, '.npmrc'), 'save-exact=true\n');
  await instalar(`-D typescript@${versiones.typescript} vitest@${versiones.vitest} @vitest/coverage-v8@${versiones.vitest}`, carpeta, 'npm install (comun)');
  fijarVersiones(carpeta);
  await ejecutar('npm run build', carpeta, 'build (comun)');
}

/** Librería común de pantallas (tabla paginada y exportación): una sola fuente, que cada app recibe copiada. */
async function crearUi(raiz, cfg, versiones) {
  const carpeta = join(raiz, 'ui');
  copiarPlantilla('ui', carpeta, { PROJECT: cfg.name });
  writeFileSync(join(carpeta, '.npmrc'), 'save-exact=true\n');
  await instalar(`-D @angular/core@${versiones.core} rxjs@${versiones.rxjs} typescript@${versiones.typescript} vitest@${versiones.vitest} @vitest/coverage-v8@${versiones.vitest}`, carpeta, 'npm install (ui)');
  await instalar('../comun', carpeta, 'npm install ../comun (ui)');
  fijarVersiones(carpeta);
}

// ---------- apps Angular ----------

function configurarAngularJson(carpetaApp, tipo) {
  const ruta = join(carpetaApp, 'angular.json');
  const aj = leerJson(ruta);
  const proyecto = Object.values(aj.projects)[0];
  const produccion = proyecto.architect.build.configurations.production;
  if (tipo === 'micro') {
    produccion.outputHashing = 'none'; // nombre estable: el shell lo carga por la URL fija de remoteEntry.json
  } else {
    // Sin CSS crítico en línea: usa un manejador onload que la CSP estricta bloquea.
    produccion.optimization = { scripts: true, styles: { minify: true, inlineCritical: false }, fonts: true };
    // ua-parser-js (dependencia de Grafana Faro) aún se publica como CommonJS.
    proyecto.architect.build.options.allowedCommonJsDependencies = ['ua-parser-js'];
  }
  for (const presupuesto of produccion.budgets ?? []) {
    if (presupuesto.type === 'anyComponentStyle') {
      presupuesto.maximumWarning = PRESUPUESTO_ESTILO_HOJA_GENERAL.aviso;
      presupuesto.maximumError = PRESUPUESTO_ESTILO_HOJA_GENERAL.error;
    }
  }
  proyecto.architect.test.options = {
    coverage: true,
    coverageInclude: ['src/app/dominio/**/*.ts', 'src/app/aplicacion/**/*.ts'],
    coverageExclude: ['**/*.spec.ts', '**/dobles-en-memoria.ts'],
    coverageReporters: ['text-summary', 'lcov'],
    coverageThresholds: { statements: COBERTURA_MINIMA, branches: COBERTURA_MINIMA, functions: COBERTURA_MINIMA, lines: COBERTURA_MINIMA },
  };
  proyecto.architect.lint = {
    builder: '@angular-eslint/builder:lint',
    options: { lintFilePatterns: ['src/**/*.ts', 'src/**/*.html'] },
  };
  escribirJson(ruta, aj);
}

function valoresPorDefectoShell(cfg) {
  return {
    API_URL: '',
    RUTA_LOGIN: '/auth/login',
    RUTA_PERFIL: '/auth/me',
    PANTALLA_INICIAL: 'portada',
    CAMPO_USUARIO: 'username',
    CAMPO_CLAVE: 'password',
    PERMISOS_POR_ROL: '{}',
    COLOR_MARCA: '',
    TELEMETRIA_URL: '',
    NOMBRE_APP: cfg.name,
    VERSION_APP: '0.0.0',
    AMBIENTE: 'desarrollo',
    ORIGENES_API: '',
    ORIGENES_MICROS: '',
    ORIGEN_TELEMETRIA: '',
    ...Object.fromEntries(cfg.micros.map((m) => [variableUrlMicro(m.name), `http://localhost:${m.port}`])),
  };
}

// config.json.template del shell: permisosPorRol es un objeto JSON, por eso su variable va sin comillas.
function plantillaConfigShell() {
  const plantilla = {
    apiUrl: '${API_URL}',
    rutaLogin: '${RUTA_LOGIN}',
    rutaPerfil: '${RUTA_PERFIL}',
    pantallaInicial: '${PANTALLA_INICIAL}',
    camposLogin: { usuario: '${CAMPO_USUARIO}', clave: '${CAMPO_CLAVE}' },
    permisosPorRol: '__PERMISOS__',
    colorMarca: '${COLOR_MARCA}',
    telemetria: { url: '${TELEMETRIA_URL}', aplicacion: '${NOMBRE_APP}', version: '${VERSION_APP}', ambiente: '${AMBIENTE}' },
  };
  return JSON.stringify(plantilla, null, 2).replace('"__PERMISOS__"', '${PERMISOS_POR_ROL}') + '\n';
}

/**
 * Entrada de mfes.json. Un micro con `modulos` (en mfe.config.json) atiende varios módulos del menú: el menú y los permisos salen
 * de la base de datos, así que solo se declara qué módulos dibuja. Sin `modulos` atiende al módulo que se llama como él.
 */
function entradaDeMicro(m, base) {
  if (m.modulos?.length) {
    return { label: m.etiqueta ?? capitalizar(m.name), tag: m.tag, modulos: m.modulos, remoteEntry: `${base}/remoteEntry.json` };
  }
  return { label: capitalizar(m.name), tag: m.tag, permission: `${m.name}:access`, menu: `${base}/menu.json`, remoteEntry: `${base}/remoteEntry.json` };
}

function plantillaManifiesto(cfg) {
  return Object.fromEntries(cfg.micros.map((m) => {
    const base = `\${${variableUrlMicro(m.name)}}`;
    return [m.name, entradaDeMicro(m, base)];
  }));
}

/** Dockerfile + despliegue/ (nginx, valores por defecto y plantillas JSON que se llenan con variables de entorno). */
function escribirDespliegue(raiz, cfg, app, tipo) {
  const carpeta = join(raiz, app.dir);
  const destino = join(carpeta, 'despliegue');
  const plantillas = join(carpetaPlantillas(), 'despliegue');
  escribirConVariables(join(plantillas, 'Dockerfile'), join(carpeta, 'Dockerfile'), { DIR: app.dir });
  escribirConVariables(join(plantillas, `nginx-${tipo}.conf.template`), join(destino, 'nginx.conf.template'), {});
  escribirConVariables(join(plantillas, '40-configuracion.sh'), join(destino, '40-configuracion.sh'), {});
  const valores = tipo === 'shell' ? valoresPorDefectoShell(cfg) : { API_URL: '', ORIGEN_SHELL: '*' };
  writeFileSync(
    join(destino, '05-valores-por-defecto.envsh'),
    '#!/bin/sh\n# Valores por defecto de las variables de entorno (se carga antes de generar nginx y los JSON).\n' +
      '# Cada ambiente los reemplaza con sus variables (ConfigMap en Kubernetes, env_file en compose).\n' +
      Object.entries(valores).map(([k, v]) => `export ${k}="\${${k}:-${v}}"`).join('\n') + '\n',
  );
  if (tipo === 'shell') {
    writeFileSync(join(destino, 'config.json.template'), plantillaConfigShell());
    escribirJson(join(destino, 'mfes.json.template'), plantillaManifiesto(cfg));
  } else {
    escribirJson(join(destino, 'config.json.template'), { apiUrl: '${API_URL}' });
  }
}

// Native Federation: el micro (remote) y el shell (dynamic host) comparten una sola copia de Angular en el navegador.
// Cada micro sigue siendo un Web Component: expone ./bootstrap, que registra su etiqueta, y los eventos mfe:* no cambian.
async function agregarFederacion(carpeta, cfg, app, tipo, core) {
  const modo = tipo === 'micro' ? 'remote' : 'dynamic-host';
  await ejecutar(
    `npx --yes ng add @angular-architects/native-federation@${core.split(".")[0]} --project ${app.dir} --type ${modo} --port ${app.port} --skip-confirmation`,
    carpeta, `ng add native-federation (${app.dir})`);
  if (tipo === 'micro') {
    const ruta = join(carpeta, 'federation.config.mjs');
    const texto = readFileSync(ruta, 'utf8');
    if (!texto.includes("'./Component': './update-this.ts'")) morir(`${app.dir}: federation.config.mjs no tiene el formato esperado.`);
    writeFileSync(ruta, texto.replace("'./Component': './update-this.ts'", "'./bootstrap': './src/bootstrap.ts'"));
  }
  // El subpath @angular/common/locales/<idioma> no entra en el import map: el locale viaja dentro de la app.
  const origen = join(carpeta, 'node_modules', '@angular', 'common', 'locales', `${cfg.idioma}.js`);
  mkdirSync(join(carpeta, 'src', 'idioma'), { recursive: true });
  writeFileSync(join(carpeta, 'src', 'idioma', 'locale.ts'),
    `/* eslint-disable */\n// @ts-nocheck\n// Copia de @angular/common/locales/${cfg.idioma}: ese subpath no entra en el import map de Native Federation.\n${readFileSync(origen, 'utf8')}`);
  const bootstrap = join(carpeta, 'src', 'bootstrap.ts');
  writeFileSync(bootstrap, readFileSync(bootstrap, 'utf8').replace(`'@angular/common/locales/${cfg.idioma}'`, "'./idioma/locale'"));
  fijarVersiones(carpeta); // versiones exactas también en lo que agregó ng add
}

async function crearAppAngular(raiz, cfg, app, tipo, variables) {
  try {
    await ejecutar(
      `npx --yes @angular/cli@${cfg.angularVersion} new ${app.dir} --defaults --skip-git --style=css --ssr=false --routing=false --ai-config=none --skip-install`,
      raiz, `ng new ${app.dir}`);
  } catch (e) {
    if (/Node\.js version/i.test(e.message))
      morir(`Tu Node (${process.version}) no sirve para Angular ${cfg.angularVersion}.\n` +
        'Angular 22 pide Node ^22.22.3, ^24.15.0 o >=26.0.0. Actualízalo (p. ej. con nvm) y vuelve a intentar.');
    throw e;
  }
  const carpeta = join(raiz, app.dir);
  writeFileSync(join(carpeta, '.npmrc'), 'save-exact=true\n');
  await instalar('', carpeta, `npm install (${app.dir})`);
  const core = versionInstalada(carpeta, '@angular/core');
  if (Number(core.split('.')[0]) < ANGULAR_MINIMO) morir(`Se instaló Angular ${core}; se requiere ${ANGULAR_MINIMO} o superior.`);
  const vitest = versionInstalada(carpeta, 'vitest');
  const dependencias = tipo === 'micro' ? `@angular/elements@${core}` : '@grafana/faro-web-sdk';
  await instalar(dependencias, carpeta, `npm install dependencias (${app.dir})`);
  await instalar(`-D angular-eslint@${core.split('.')[0]} eslint@9 typescript-eslint @eslint/js@9 @vitest/coverage-v8@${vitest}`, carpeta, `npm install calidad (${app.dir})`);

  rmSync(join(carpeta, 'src', 'app'), { recursive: true, force: true });
  copiarPlantilla(`${tipo}-angular`, carpeta, variables);
  copiarPlantilla('calidad', carpeta, {});
  configurarAngularJson(carpeta, tipo);
  await agregarFederacion(carpeta, cfg, app, tipo, core);

  const pkg = leerJson(join(carpeta, 'package.json'));
  pkg.scripts = {
    ng: 'ng',
    build: 'ng build',
    test: 'ng test --watch=false',
    lint: 'ng lint',
    formatear: 'prettier --write "src/**/*.{ts,html,css,json}"',
    auditar: 'npm audit --audit-level=high',
    ...(tipo === 'micro'
      ? {
          'sincronizar-ui': 'node ../tools/sincronizar-ui.mjs',
          ...Object.fromEntries(['build', 'test', 'lint', 'start', 'dev:solo'].map((s) => [`pre${s}`, 'npm run sincronizar-ui'])),
          start: `ng serve --port ${app.port}`,
          'dev:solo': `ng serve --port ${app.port}`,
        }
      : { start: `ng serve --port ${app.port}` }),
  };
  if (tipo === 'micro') {
    const ruta = join(carpeta, 'tsconfig.json');
    const texto = readFileSync(ruta, 'utf8').replace(/"module": "preserve"/, `"module": "preserve",
    "paths": {
      "@${cfg.name}/ui": ["./src/app/compartido/ui/index.ts"]
    }`);
    writeFileSync(ruta, texto);
  }
  escribirJson(join(carpeta, 'package.json'), pkg);
  return { core, vitest, typescript: versionInstalada(carpeta, 'typescript'), rxjs: versionInstalada(carpeta, 'rxjs') };
}

async function enlazarComun(raiz, app) {
  const carpeta = join(raiz, app.dir);
  await instalar('../comun', carpeta, `npm install ../comun (${app.dir})`);
  fijarVersiones(carpeta);
}

// ---------- manifiesto, configuración y README ----------

function entradaManifiesto(m) {
  const base = `http://localhost:${m.port}`;
  return entradaDeMicro(m, base);
}

function agregarAlManifiesto(raiz, cfg, m) {
  const publico = join(raiz, cfg.shell.dir, 'public');
  mkdirSync(publico, { recursive: true });
  const archivo = join(publico, 'mfes.json');
  const actual = existsSync(archivo) ? leerJson(archivo) : {};
  actual[m.name] = entradaManifiesto(m);
  escribirJson(archivo, actual);
}

function escribirConfigShell(raiz, cfg) {
  const archivo = join(raiz, cfg.shell.dir, 'public', 'config.json');
  if (existsSync(archivo)) return;
  mkdirSync(dirname(archivo), { recursive: true });
  const primero = cfg.micros[0]?.name;
  escribirJson(archivo, {
    apiUrl: `http://localhost:${cfg.api?.port ?? PUERTO_API_EJEMPLO}`,
    rutaLogin: '/auth/login',
    rutaPerfil: '/auth/me',
    pantallaInicial: 'portada',
    camposLogin: { usuario: 'username', clave: 'password' },
    ...(cfg.api?.mock ? { ayudaLogin: `Demo: admin / admin · demo / demo${primero ? ` · ${primero} / ${primero}` : ''}` } : {}),
    permisosPorRol: {},
    colorMarca: '',
    telemetria: { url: '', aplicacion: cfg.name, version: '0.0.0', ambiente: 'desarrollo' },
  });
}

function escribirReadme(raiz, cfg) {
  const filas = [
    `| shell | ${cfg.shell.port} | \`${cfg.shell.dir}/\` | — |`,
    ...cfg.micros.map((m) => `| ${m.name} | ${m.port} | \`${m.dir}/\` | \`<${m.tag}>\`, ruta \`/${m.name}\` |`),
  ].join('\n');
  writeFileSync(join(raiz, 'README.md'), `# ${cfg.name}

Microfrontends Angular ${cfg.angularVersion}: un **shell** y varios **micros** (Web Components) que el shell carga en
tiempo de ejecución según \`${cfg.shell.dir}/public/mfes.json\`. Código compartido sin framework en \`comun/\`.

| App | Puerto | Carpeta | Etiqueta / ruta |
|---|---|---|---|
${filas}

## Comandos

\`\`\`bash
npm run install:all          # (al clonar) comun + todas las apps con npm ci
npm start                    # shell + micros + API de ejemplo → http://localhost:${cfg.shell.port}
npm run lint                 # ESLint (incluye las reglas de capas) en todas las apps
npm test                     # pruebas con cobertura mínima ${COBERTURA_MINIMA} % en dominio y aplicación
npm run build                # compilación de producción
npm run auditar              # npm audit (vulnerabilidades altas o críticas)
node tools/mfe.mjs add <modulo>   # agrega micro-<modulo>
\`\`\`

Cada micro también corre solo: \`cd micro-<modulo> && npm run dev:solo\`.

## Arquitectura de cada app

\`\`\`
src/app/
  dominio/          modelos y reglas puras (sin Angular)            → pruebas unitarias
  aplicacion/       fachadas/servicios con signals + puertos        → pruebas con dobles en memoria
  infraestructura/  adaptadores (HTTP, navegador, puente)           → implementan los puertos
  presentacion/     un componente por carpeta (.ts y .html); los estilos van en una hoja general
  app.config.ts     raíz de composición: une puertos e implementaciones
\`\`\`

ESLint falla si una capa importa otra que no debe. Detalle en el skill: \`references/arquitectura.md\`.

## Configuración y despliegue

- Desarrollo: \`public/config.json\` (y \`mfes.json\` en el shell).
- Contenedor: \`docker build -f <app>/Dockerfile -t <app>:<version> .\` desde esta carpeta. Al arrancar, los JSON se
  generan desde variables de entorno (lista y valores por defecto en \`<app>/despliegue/05-valores-por-defecto.envsh\`).
- Usuarios de la API de ejemplo: **admin / admin**, **demo / demo** (solo lectura) o **<modulo> / <modulo>**.
  Con tu API real: \`"api": { "mock": false }\` en \`${CONFIG}\` y \`apiUrl\` en la configuración.
`);
}

function escribirArchivosRaiz(raiz, cfg) {
  escribirJson(join(raiz, CONFIG), cfg);
  escribirJson(join(raiz, 'package.json'), {
    name: cfg.name, private: true, version: '0.0.0',
    scripts: {
      start: 'node tools/dev.mjs',
      add: 'node tools/mfe.mjs add',
      'install:all': 'node tools/mfe.mjs install',
      lint: 'node tools/mfe.mjs ejecutar lint',
      test: 'node tools/mfe.mjs ejecutar test',
      build: 'node tools/mfe.mjs ejecutar build',
      auditar: 'node tools/mfe.mjs ejecutar auditar',
    },
  });
  writeFileSync(join(raiz, '.gitignore'), 'node_modules\ndist\n.angular\ncoverage\nout-tsc\n**/src/app/compartido/\n');
  writeFileSync(join(raiz, '.dockerignore'), '**/node_modules\n**/dist\n**/.angular\n**/coverage\n**/out-tsc\n.git\n');
  // Lo que se ejecuta dentro del contenedor Linux debe quedar con LF aunque Git convierta a CRLF en Windows.
  writeFileSync(join(raiz, '.gitattributes'), '* text=auto\n*.sh text eol=lf\n*.envsh text eol=lf\n*.template text eol=lf\nDockerfile text eol=lf\n');
  escribirConVariables(join(carpetaPlantillas(), 'proyecto', 'CLAUDE.md'), join(raiz, 'CLAUDE.md'), { PROJECT: cfg.name });
  escribirReadme(raiz, cfg);
}

// ---------- comandos ----------

async function paso(etiqueta, promesa) {
  const inicio = Date.now();
  decir(`… ${etiqueta}`);
  const resultado = await promesa;
  decir(`✔ ${etiqueta} (${Math.round((Date.now() - inicio) / 1000)} s)`);
  return resultado;
}

async function esperarTodos(trabajos) {
  const resultados = await Promise.allSettled(trabajos);
  const fallidos = resultados.filter((r) => r.status === 'rejected');
  if (fallidos.length) morir(fallidos.map((f) => f.reason.message).join('\n\n'));
  return resultados.map((r) => r.value);
}

const variablesDe = (cfg, app) => ({
  NAME: app.name, TAG: app.tag ?? '', PORT: String(app.port), PROJECT: cfg.name,
  INITIAL: cfg.name.charAt(0).toUpperCase(), LOCALE: cfg.idioma,
  API_URL: `http://localhost:${cfg.api?.port ?? PUERTO_API_EJEMPLO}`,
});

async function iniciar(carpeta, opciones) {
  if (!carpeta) morir('Uso: node mfe.mjs init <carpeta> [--shell <nombre>] [--micro <modulo> ...]');
  const raiz = resolve(carpeta);
  if (existsSync(raiz) && readdirSync(raiz).length) morir(`La carpeta ${raiz} ya existe y no está vacía.`);
  const modulos = (opciones.micro.length ? opciones.micro : ['ejemplo']).map((m) => validarNombre(m, 'micro'));
  if (new Set(modulos).size !== modulos.length) morir('Hay nombres de micro repetidos.');
  const nombreShell = validarNombre(opciones.shell ?? SHELL_POR_DEFECTO, 'shell');

  const cfg = {
    name: basename(raiz),
    angularVersion: opciones['angular-version'] ?? ANGULAR_POR_DEFECTO,
    idioma: opciones.idioma ?? IDIOMA_POR_DEFECTO,
    shell: { name: 'shell', dir: `shell-${nombreShell}`, port: PUERTO_SHELL },
    api: { mock: true, port: PUERTO_API_EJEMPLO },
    micros: modulos.map((m, i) => crearMicro(m, PUERTO_SHELL + 1 + i)),
  };

  mkdirSync(join(raiz, 'tools'), { recursive: true });
  for (const f of ['mfe.mjs', 'serve.mjs', 'dev.mjs', 'mock-api.mjs', 'sincronizar-ui.mjs']) cpSync(join(AQUI, f), join(raiz, 'tools', f));
  cpSync(carpetaPlantillas(), join(raiz, 'tools', 'templates'), { recursive: true });
  escribirArchivosRaiz(raiz, cfg);

  decir(`\nCreando "${cfg.name}": ${cfg.shell.dir} y ${cfg.micros.map((m) => m.dir).join(', ')} (Angular ${cfg.angularVersion}) en paralelo…\n`);
  const versiones = await esperarTodos([
    paso(cfg.shell.dir, crearAppAngular(raiz, cfg, cfg.shell, 'shell', variablesDe(cfg, cfg.shell))),
    ...cfg.micros.map((m) => paso(m.dir, crearAppAngular(raiz, cfg, m, 'micro', variablesDe(cfg, m)))),
  ]);
  await paso('comun', crearComun(raiz, cfg, versiones[0]));
  await paso('ui', crearUi(raiz, cfg, versiones[0]));
  await esperarTodos([cfg.shell, ...cfg.micros].map((a) => paso(`enlazar comun en ${a.dir}`, enlazarComun(raiz, a))));

  for (const m of cfg.micros) agregarAlManifiesto(raiz, cfg, m);
  escribirConfigShell(raiz, cfg);
  for (const app of [cfg.shell, ...cfg.micros]) escribirDespliegue(raiz, cfg, app, app === cfg.shell ? 'shell' : 'micro');
  decir(`\n✔ Listo. Para probar:\n   cd ${carpeta}\n   npm start        # → http://localhost:${cfg.shell.port}\n   npm run lint && npm test\n`);
}

async function agregar(nombre) {
  const raiz = buscarRaiz() ?? morir(`No encuentro ${CONFIG}. Ejecuta este comando dentro de un proyecto creado con "init".`);
  const modulo = validarNombre(nombre, 'micro');
  const cfg = leerJson(join(raiz, CONFIG));
  if (cfg.micros.some((m) => m.name === modulo)) morir(`Ya existe micro-${modulo}.`);
  const puerto = Math.max(cfg.shell.port, ...cfg.micros.map((m) => m.port)) + 1;
  const m = crearMicro(modulo, puerto);
  await paso(`${m.dir} en el puerto ${puerto}`, crearAppAngular(raiz, cfg, m, 'micro', variablesDe(cfg, m)));
  await paso(`enlazar comun en ${m.dir}`, enlazarComun(raiz, m));
  cfg.micros.push(m);
  escribirJson(join(raiz, CONFIG), cfg);
  agregarAlManifiesto(raiz, cfg, m);
  escribirDespliegue(raiz, cfg, m, 'micro');
  escribirDespliegue(raiz, cfg, cfg.shell, 'shell'); // nueva variable URL_MICRO_* y entrada en mfes.json.template
  escribirReadme(raiz, cfg);
  decir(`\n✔ micro-${modulo} agregado. El shell lo muestra en /${modulo} (reinicia "npm start").\n`);
}

function carpetasDelProyecto(raiz) {
  const cfg = leerJson(join(raiz, CONFIG));
  return ['comun', 'ui', cfg.shell.dir, ...cfg.micros.map((m) => m.dir)];
}

async function instalarTodo() {
  const raiz = buscarRaiz() ?? morir(`No encuentro ${CONFIG}.`);
  const [comun, ...apps] = carpetasDelProyecto(raiz);
  await paso('npm ci en comun', ejecutar('npm ci --no-audit --no-fund && npm run build', join(raiz, comun)));
  await esperarTodos(apps.map((a) => paso(`npm ci en ${a}`, ejecutar('npm ci --no-audit --no-fund', join(raiz, a)))));
}

/** Corre un script en comun y en cada app, una tras otra; al final falla si alguna falló. */
async function ejecutarEnTodas(script) {
  if (!script) morir('Uso: node mfe.mjs ejecutar <script>   (lint, test, build, auditar…)');
  const raiz = buscarRaiz() ?? morir(`No encuentro ${CONFIG}.`);
  const fallidas = [];
  for (const carpeta of carpetasDelProyecto(raiz)) {
    const pkg = leerJson(join(raiz, carpeta, 'package.json'));
    if (!pkg.scripts?.[script]) continue;
    try {
      const salida = await paso(`${script} en ${carpeta}`, ejecutar(`npm run ${script}`, join(raiz, carpeta)));
      decir(salida.split('\n').filter((l) => l.trim()).slice(-8).join('\n'));
    } catch (e) {
      decir(e.message);
      fallidas.push(carpeta);
    }
  }
  if (fallidas.length) morir(`"${script}" falló en: ${fallidas.join(', ')}`);
}

const [comando, ...resto] = process.argv.slice(2);
const { posicionales, opciones } = leerArgumentos(resto);
if (comando === 'init') await iniciar(posicionales[0], opciones);
else if (comando === 'add') await agregar(posicionales[0]);
else if (comando === 'install') await instalarTodo();
else if (comando === 'ejecutar') await ejecutarEnTodas(posicionales[0]);
else morir('Comandos: init | add | install | ejecutar\n  node mfe.mjs init <carpeta> --shell facturacion --micro emision-comprobantes --micro inventario\n  node mfe.mjs add <modulo>');
