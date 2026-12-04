#!/usr/bin/env node
// Generador de microfrontends: 1 shell + N micros (Angular >= 21, React, Vue).
//
//   node mfe.mjs init <carpeta> --shell angular|react|vue [--micro nombre:framework ...] [--angular-version latest]
//   node mfe.mjs add <nombre> <angular|react|vue>          (desde dentro de un proyecto creado con init)
//
// Contrato: cada micro se publica como un Web Component (<mfe-nombre>) en un bundle JS.
// El shell lee public/mfes.json en runtime y carga el micro que corresponda a la ruta.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRAMEWORKS = ['angular', 'react', 'vue'];
const MIN_ANGULAR = 21;
const CONFIG = 'mfe.config.json';

const die = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };
const say = (msg) => console.log(msg);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, o) => writeFileSync(p, JSON.stringify(o, null, 2) + '\n');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const templatesDir = () =>
  [join(HERE, 'templates'), join(HERE, '..', 'assets', 'templates')].find(existsSync) ?? die('No encuentro la carpeta de templates.');

function run(command, cwd, label = command) {
  return new Promise((ok, ko) => {
    const p = spawn(command, { cwd, shell: true, env: { ...process.env, CI: '1', NG_CLI_ANALYTICS: 'false' } });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('error', ko);
    p.on('close', (code) =>
      code === 0 ? ok(out) : ko(new Error(`"${label}" falló (código ${code}):\n${out.split('\n').slice(-25).join('\n')}`)));
  });
}

// npm install con reintento: npm 10.9.x tiene un bug ("edgesOut") con dependencias opcionales de jsdom.
async function npmInstall(args, cwd, label) {
  const cmd = `npm install ${args} --no-audit --no-fund`.replace(/\s+/g, ' ');
  try {
    return await run(cmd, cwd, label);
  } catch (e) {
    if (/edgesOut/.test(e.message)) return run(`${cmd} --legacy-peer-deps`, cwd, `${label} (reintento)`);
    throw e;
  }
}

function copyTemplate(kind, dest, vars) {
  const src = join(templatesDir(), kind);
  const walk = (rel) => {
    for (const e of readdirSync(join(src, rel), { withFileTypes: true })) {
      const r = join(rel, e.name);
      if (e.isDirectory()) { walk(r); continue; }
      let text = readFileSync(join(src, r), 'utf8');
      for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`__${k}__`, v);
      mkdirSync(dirname(join(dest, r)), { recursive: true });
      writeFileSync(join(dest, r), text);
    }
  };
  walk('');
}

function parseArgs(argv) {
  const pos = [];
  const opts = { micro: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const key = a.slice(2);
    const val = argv[++i];
    if (val === undefined) die(`Falta el valor de --${key}`);
    if (key === 'micro') opts.micro.push(val); else opts[key] = val;
  }
  return { pos, opts };
}

function checkName(name) {
  if (!/^[a-z][a-z0-9-]*$/.test(name ?? '') || name === 'shell')
    die(`Nombre inválido "${name}": usa minúsculas, números y guiones (ej. orders, customer-portal). "shell" está reservado.`);
}
function checkFramework(fw) {
  if (!FRAMEWORKS.includes(fw)) die(`Framework inválido "${fw}". Opciones: ${FRAMEWORKS.join(', ')}.`);
}
const makeMicro = (name, framework, port) => ({ name, framework, dir: `mfe-${name}`, port, tag: `mfe-${name}` });

function findRoot(start = process.cwd()) {
  let d = start;
  for (;;) {
    if (existsSync(join(d, CONFIG))) return d;
    const up = dirname(d);
    if (up === d) return null;
    d = up;
  }
}

// ---------- scaffolding ----------

async function scaffoldAngular(root, dir, kind, ver, vars) {
  try {
    await run(
      `npx --yes @angular/cli@${ver} new ${dir} --defaults --skip-git --style=css --ssr=false --routing=${kind === 'shell'} --ai-config=none --skip-install`,
      root, `ng new ${dir}`);
  } catch (e) {
    if (/minimum Node\.js version/i.test(e.message))
      die(`Tu versión de Node (${process.version}) es muy antigua para Angular "${ver}".\n` +
          `Actualiza Node, o usa una versión de Angular anterior (mínimo ${MIN_ANGULAR}): --angular-version ${MIN_ANGULAR}`);
    throw e;
  }
  const appDir = join(root, dir);
  await npmInstall('', appDir, `npm install (${dir})`);
  const core = readJson(join(appDir, 'node_modules', '@angular', 'core', 'package.json')).version;
  if (Number(core.split('.')[0]) < MIN_ANGULAR) die(`Se instaló Angular ${core}; se requiere ${MIN_ANGULAR} o superior.`);
  if (kind === 'micro') await npmInstall(`@angular/elements@${core}`, appDir, `npm i @angular/elements (${dir})`);

  rmSync(join(appDir, 'src', 'app'), { recursive: true, force: true });
  copyTemplate(`${kind}-angular`, appDir, vars);

  const pkg = readJson(join(appDir, 'package.json'));
  const aj = readJson(join(appDir, 'angular.json'));
  const project = Object.keys(aj.projects)[0];
  if (kind === 'micro') {
    const prod = aj.projects[project].architect.build.configurations?.production;
    if (prod) prod.outputHashing = 'none'; // nombre de archivo estable: main.js
    writeJson(join(appDir, 'angular.json'), aj);
    pkg.scripts.start = `node ../tools/serve.mjs dist/${project}/browser ${vars.PORT} -- ng build --watch --configuration development`;
    pkg.scripts['dev:solo'] = `ng serve --port ${vars.PORT}`;
  } else {
    pkg.scripts.start = `ng serve --port ${vars.PORT}`;
  }
  writeJson(join(appDir, 'package.json'), pkg);
  return core;
}

async function scaffoldVite(root, dir, kind, fw, vars, scripts) {
  const appDir = join(root, dir);
  mkdirSync(appDir, { recursive: true });
  copyTemplate(`${kind}-${fw}`, appDir, vars);
  writeJson(join(appDir, 'package.json'), { name: dir, private: true, version: '0.0.0', type: 'module', scripts });
  const deps = { react: 'react react-dom' + (kind === 'shell' ? ' react-router-dom' : ''), vue: 'vue' + (kind === 'shell' ? ' vue-router' : '') }[fw];
  const dev = { react: 'vite @vitejs/plugin-react typescript @types/react @types/react-dom', vue: 'vite @vitejs/plugin-vue typescript' }[fw];
  await npmInstall(deps, appDir, `npm install (${dir})`);
  await npmInstall(`-D ${dev}`, appDir, `npm install -D (${dir})`);
  return readJson(join(appDir, 'package.json')).dependencies[fw];
}

async function scaffoldMicro(root, cfg, m) {
  const vars = { NAME: m.name, TAG: m.tag, PORT: String(m.port), PROJECT: cfg.name, INITIAL: cfg.name.charAt(0).toUpperCase() };
  if (m.framework === 'angular') return scaffoldAngular(root, m.dir, 'micro', cfg.angularVersion, vars);
  return scaffoldVite(root, m.dir, 'micro', m.framework, vars, {
    start: `node ../tools/serve.mjs dist ${m.port} -- vite build --watch`,
    'dev:solo': `vite --port ${m.port}`,
    build: 'vite build',
  });
}

async function scaffoldShell(root, cfg) {
  const s = cfg.shell;
  const vars = { NAME: 'shell', TAG: '', PORT: String(s.port), PROJECT: cfg.name, INITIAL: cfg.name.charAt(0).toUpperCase() };
  if (s.framework === 'angular') return scaffoldAngular(root, s.dir, 'shell', cfg.angularVersion, vars);
  return scaffoldVite(root, s.dir, 'shell', s.framework, vars, {
    start: `vite --port ${s.port}`, build: 'vite build', preview: `vite preview --port ${s.port}`,
  });
}

// ---------- manifest / readme ----------

function manifestEntry(m) {
  const base = `http://localhost:${m.port}`;
  const common = { label: cap(m.name), tag: m.tag, permission: `${m.name}:access`, menu: `${base}/menu.json` };
  return m.framework === 'angular'
    ? { ...common, script: `${base}/main.js` }
    : { ...common, script: `${base}/mfe-${m.name}.js`, style: `${base}/mfe-${m.name}.css` };
}

function addToManifest(root, cfg, m) {
  const pub = join(root, cfg.shell.dir, 'public');
  mkdirSync(pub, { recursive: true });
  const file = join(pub, 'mfes.json');
  const current = existsSync(file) ? readJson(file) : {};
  current[m.name] = manifestEntry(m);
  writeJson(file, current);
}

function writeShellConfig(root, cfg) {
  const file = join(root, cfg.shell.dir, 'public', 'config.json');
  if (existsSync(file)) return;
  mkdirSync(dirname(file), { recursive: true });
  const first = cfg.micros[0]?.name;
  writeJson(file, {
    apiUrl: `http://localhost:${cfg.api?.port ?? 4000}`,
    loginPath: '/auth/login',
    mePath: '/auth/me',
    landing: 'home',
    ...(cfg.api?.mock ? { loginHint: `Demo: admin / admin · demo / demo${first ? ` · ${first} / ${first}` : ''}` } : {}),
  });
}

function writeReadme(root, cfg) {
  const rows = [
    `| shell | ${cfg.shell.framework} | ${cfg.shell.port} | \`${cfg.shell.dir}/\` |`,
    ...cfg.micros.map((m) => `| ${m.name} | ${m.framework} | ${m.port} | \`${m.dir}/\` |`),
  ].join('\n');
  writeFileSync(join(root, 'README.md'), `# ${cfg.name}

Microfrontends con un **shell** y varios **micros**. Cada micro es un Web Component (\`<mfe-nombre>\`)
que el shell carga en runtime según \`${cfg.shell.dir}/public/mfes.json\`.

| App | Framework | Puerto | Carpeta |
|---|---|---|---|
${rows}

## Comandos

\`\`\`bash
npm run install:all     # (solo si clonaste el repo) instala dependencias de cada app
npm start               # levanta shell + todos los micros → http://localhost:${cfg.shell.port}
node tools/mfe.mjs add <nombre> <angular|react|vue>   # agrega un micro nuevo
\`\`\`

Cada micro también se puede probar solo: \`cd mfe-<nombre> && npm run dev:solo\`.

## Login (JWT) y permisos
El shell pide login, guarda el token (solo él) y arma el menú con los módulos que el usuario puede ver; cada micro aporta su submenú (\`public/menu.json\`).
Con la API de ejemplo (\`tools/mock-api.mjs\`, se levanta con \`npm start\`) puedes entrar con: **admin / admin** (todo), **demo / demo** (solo lectura) o **<micro> / <micro>** (solo ese módulo).
Para usar tu API real: pon \`"api": { "mock": false }\` en \`mfe.config.json\` y cambia \`apiUrl\` en \`shell/public/config.json\` (detalles en el skill: references/contrato.md).

## Notas
- La primera vez, el shell puede mostrar error de carga mientras los micros terminan su primer build: recarga la página.
- Al cambiar código de un micro se recompila solo; recarga el navegador para verlo en el shell.
- Para producción: publica cada micro en su URL y crea un \`mfes.json\` con esas URLs (el shell lo lee al iniciar).
- Comunicación entre micros: \`window.dispatchEvent(new CustomEvent('mfe:evento', { detail }))\`. No compartas estado global.
`);
}

function writeRootFiles(root, cfg) {
  writeJson(join(root, CONFIG), cfg);
  writeJson(join(root, 'package.json'), {
    name: cfg.name, private: true, version: '0.0.0',
    scripts: {
      start: 'node tools/dev.mjs',
      add: 'node tools/mfe.mjs add',
      'install:all': 'node tools/mfe.mjs install',
    },
  });
  writeFileSync(join(root, '.gitignore'), 'node_modules\ndist\n.angular\n');
  writeReadme(root, cfg);
}

// ---------- comandos ----------

async function step(label, promise) {
  const t = Date.now();
  say(`… ${label}`);
  const result = await promise;
  say(`✔ ${label} (${Math.round((Date.now() - t) / 1000)} s)`);
  return result;
}

async function init(dir, opts) {
  if (!dir) die('Uso: node mfe.mjs init <carpeta> --shell angular|react|vue [--micro nombre:framework ...]');
  const shellFw = opts.shell ?? 'angular';
  checkFramework(shellFw);
  const root = resolve(dir);
  if (existsSync(root) && readdirSync(root).length) die(`La carpeta ${root} ya existe y no está vacía.`);

  const specs = (opts.micro.length ? opts.micro : [`ejemplo:${shellFw}`]).map((s) => {
    const [name, fw] = s.split(':');
    checkName(name);
    checkFramework(fw);
    return { name, fw };
  });
  if (new Set(specs.map((s) => s.name)).size !== specs.length) die('Hay nombres de micro repetidos.');

  const cfg = {
    name: basename(root),
    angularVersion: opts['angular-version'] ?? 'latest',
    shell: { dir: 'shell', framework: shellFw, port: 4200 },
    api: { mock: true, port: 4000 },
    micros: specs.map((s, i) => makeMicro(s.name, s.fw, 4201 + i)),
  };

  mkdirSync(join(root, 'tools'), { recursive: true });
  for (const f of ['mfe.mjs', 'serve.mjs', 'dev.mjs', 'mock-api.mjs']) cpSync(join(HERE, f), join(root, 'tools', f));
  cpSync(templatesDir(), join(root, 'tools', 'templates'), { recursive: true });
  writeRootFiles(root, cfg);

  say(`\nCreando "${cfg.name}" con shell ${shellFw} y ${cfg.micros.length} micro(s) en paralelo…\n`);
  const jobs = [
    step(`shell (${shellFw})`, scaffoldShell(root, cfg)),
    ...cfg.micros.map((m) => step(`micro ${m.name} (${m.framework})`, scaffoldMicro(root, cfg, m))),
  ];
  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) die(failed.map((f) => f.reason.message).join('\n\n'));

  for (const m of cfg.micros) addToManifest(root, cfg, m);
  writeShellConfig(root, cfg);
  say(`\n✔ Listo. Para probar:\n   cd ${dir}\n   npm start        # → http://localhost:${cfg.shell.port}\n`);
}

async function add(name, fw) {
  const root = findRoot();
  if (!root) die(`No encuentro ${CONFIG}. Ejecuta este comando dentro de un proyecto creado con "init".`);
  checkName(name);
  checkFramework(fw);
  const cfg = readJson(join(root, CONFIG));
  if (cfg.micros.some((m) => m.name === name)) die(`Ya existe un micro llamado "${name}".`);
  const port = Math.max(cfg.shell.port, ...cfg.micros.map((m) => m.port)) + 1;
  const m = makeMicro(name, fw, port);
  await step(`micro ${name} (${fw}) en puerto ${port}`, scaffoldMicro(root, cfg, m));
  cfg.micros.push(m);
  writeJson(join(root, CONFIG), cfg);
  addToManifest(root, cfg, m);
  writeReadme(root, cfg);
  say(`\n✔ Micro "${name}" agregado. El shell lo mostrará solo en /${name} (reinicia "npm start").\n`);
}

async function installAll() {
  const root = findRoot() ?? die(`No encuentro ${CONFIG}.`);
  const cfg = readJson(join(root, CONFIG));
  await Promise.all([cfg.shell, ...cfg.micros].map((a) => step(`npm install en ${a.dir}`, npmInstall('', join(root, a.dir), `npm install (${a.dir})`))));
}

const [cmd, ...rest] = process.argv.slice(2);
const { pos, opts } = parseArgs(rest);
if (cmd === 'init') await init(pos[0], opts);
else if (cmd === 'add') await add(pos[0], pos[1]);
else if (cmd === 'install') await installAll();
else die('Comandos: init | add | install\n  node mfe.mjs init <carpeta> --shell angular|react|vue --micro orders:react --micro users:vue\n  node mfe.mjs add <nombre> <angular|react|vue>');
