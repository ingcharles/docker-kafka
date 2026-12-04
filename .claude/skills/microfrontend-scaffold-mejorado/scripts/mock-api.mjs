#!/usr/bin/env node
// API de ejemplo con JWT (HS256) SOLO para desarrollo. Cuando tengas tu API real:
//  1) pon "api.mock": false en mfe.config.json  2) cambia "apiUrl" en public/config.json del shell y de cada micro.
//
//   POST /auth/login  { username, password }  →  { accessToken, tokenType, expiresIn }
//   GET  /auth/me     (Authorization: Bearer <jwt>)  →  { user: { id, name, email }, permissions: [...] }
//   GET  /registros    y  POST /registros { nombre }   →  datos en memoria para el micro de ejemplo
import http from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'mfe.config.json'), 'utf8'));
const port = cfg.api?.port ?? 4000;
const SECRET = 'solo-para-desarrollo-cambia-esto';
const TTL = 60 * 60; // 1 hora

// Usuarios de ejemplo: admin (todo), demo (solo lectura) y uno por micro (todos sus permisos).
const users = {
  admin: { password: 'admin', name: 'Administrador', permissions: ['*'] },
  demo: {
    password: 'demo', name: 'Usuario demo (solo lectura)',
    permissions: cfg.micros.flatMap((m) => [`${m.name}:access`, `${m.name}:read`]),
  },
  ...Object.fromEntries(cfg.micros.map((m) => [m.name, {
    password: m.name, name: `Usuario ${m.name}`,
    permissions: [`${m.name}:access`, `${m.name}:read`, `${m.name}:write`],
  }])),
};

// Datos del micro de ejemplo (se pierden al reiniciar).
const registros = [{ id: '1', nombre: 'Registro de ejemplo' }];

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const mac = (data) => createHmac('sha256', SECRET).update(data).digest();

function sign(payload) {
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`;
  return `${body}.${mac(body).toString('base64url')}`;
}
function verify(token) {
  const [h, p, s] = String(token).split('.');
  if (!h || !p || !s) return null;
  const expected = mac(`${h}.${p}`);
  const given = Buffer.from(s, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  return payload.exp * 1000 > Date.now() ? payload : null;
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((ok, ko) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 10_000) { req.destroy(); ko(new Error('Body muy grande')); } });
    req.on('end', () => { try { ok(JSON.parse(data || '{}')); } catch { ok({}); } });
  });
}

http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, traceparent');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const { pathname } = new URL(req.url, 'http://localhost');

  if (req.method === 'POST' && pathname === '/auth/login') {
    const { username, password } = await readBody(req);
    const u = users[String(username ?? '').toLowerCase()];
    if (!u || u.password !== password) return send(res, 401, { message: 'Credenciales inválidas' });
    const iat = Math.floor(Date.now() / 1000);
    const accessToken = sign({ sub: String(username).toLowerCase(), name: u.name, iat, exp: iat + TTL });
    return send(res, 200, { accessToken, tokenType: 'Bearer', expiresIn: TTL });
  }

  if (req.method === 'GET' && pathname === '/auth/me') {
    const payload = verify((req.headers.authorization ?? '').replace(/^Bearer /i, ''));
    if (!payload) return send(res, 401, { message: 'Token inválido o vencido' });
    const u = users[payload.sub];
    return send(res, 200, { user: { id: payload.sub, name: u.name, email: `${payload.sub}@example.com` }, permissions: u.permissions });
  }

  if (pathname === '/registros') {
    const payload = verify((req.headers.authorization ?? '').replace(/^Bearer /i, ''));
    if (!payload) return send(res, 401, { codigo: 'EJ-401', message: 'Token inválido o vencido' });
    if (req.method === 'GET') return send(res, 200, registros);
    if (req.method === 'POST') {
      const { nombre } = await readBody(req);
      if (typeof nombre !== 'string' || !nombre.trim()) return send(res, 400, { codigo: 'EJ-400', message: 'El nombre es obligatorio.' });
      const registro = { id: String(registros.length + 1), nombre: nombre.trim().slice(0, 80) };
      registros.push(registro);
      return send(res, 201, registro);
    }
  }

  send(res, 404, { message: 'No existe' });
}).listen(port, () => console.log(`API de ejemplo en http://localhost:${port}  (usuarios: ${Object.keys(users).join(', ')})`));
