#!/usr/bin/env node
// Levanta shell + todos los micros a la vez (npm start en cada carpeta).
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'mfe.config.json'), 'utf8'));
const apps = [
  { name: 'shell', dir: cfg.shell.dir, port: cfg.shell.port },
  ...cfg.micros.map((m) => ({ name: m.name, dir: m.dir, port: m.port })),
];

if (cfg.api?.mock) apps.push({ name: 'api', command: 'node tools/mock-api.mjs', dir: '.' });

const children = apps.map((app) => {
  const child = spawn(app.command ?? 'npm start', {
    cwd: join(root, app.dir), shell: true, stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  const prefix = `[${app.name}]`.padEnd(16);
  for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
    let buf = '';
    stream.on('data', (d) => {
      buf += d;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const l of lines) out.write(`${prefix}${l}\n`);
    });
  }
  return child;
});

console.log(`Shell: http://localhost:${cfg.shell.port}`);
if (cfg.api?.mock) console.log(`  API de ejemplo: http://localhost:${cfg.api.port ?? 4000}`);
for (const m of cfg.micros) console.log(`  micro ${m.name} (${m.framework}): http://localhost:${m.port}`);

const stop = () => {
  for (const c of children) {
    try {
      if (process.platform === 'win32') spawn(`taskkill /pid ${c.pid} /T /F`, { shell: true });
      else process.kill(-c.pid, 'SIGTERM');
    } catch { /* ya terminó */ }
  }
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
