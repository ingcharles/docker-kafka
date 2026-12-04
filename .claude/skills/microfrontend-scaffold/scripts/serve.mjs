#!/usr/bin/env node
// Servidor estático mínimo con CORS para servir el build de un micro.
// Uso: node serve.mjs <carpeta> <puerto> [-- comando que se queda vigilando, ej: vite build --watch]
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';

const args = process.argv.slice(2);
const sep = args.indexOf('--');
const [dir, portStr] = sep === -1 ? args : args.slice(0, sep);
const watchCmd = sep === -1 ? '' : args.slice(sep + 1).join(' ');
const root = resolve(dir);
const port = Number(portStr);

const types = {
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.html': 'text/html', '.map': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://localhost');
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404); return res.end('No existe (¿terminó el primer build?)'); }
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Sirviendo ${root} en http://localhost:${port}`));

if (watchCmd) {
  const child = spawn(watchCmd, { stdio: 'inherit', shell: true, detached: process.platform !== 'win32' });
  const stop = () => {
    try {
      if (process.platform === 'win32') spawn(`taskkill /pid ${child.pid} /T /F`, { shell: true });
      else process.kill(-child.pid, 'SIGTERM');
    } catch { /* ya terminó */ }
    process.exit();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  child.on('exit', (code) => process.exit(code ?? 0));
}
