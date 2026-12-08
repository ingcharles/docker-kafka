#!/usr/bin/env node
// Copia la librería común ui/src a <app>/src/app/compartido/ui (la copia no se versiona: ui/ es la única fuente).
// Se ejecuta desde la carpeta de la app (npm run sincronizar-ui) antes de compilar, probar, revisar o servir, así
// la app y los componentes comunes comparten una sola copia de Angular. Los .spec.ts se prueban en ui/.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const app = process.cwd();
const origen = resolve(app, '..', 'ui', 'src');
const destino = join(app, 'src', 'app', 'compartido', 'ui');

if (!existsSync(origen)) {
  console.log('Sin carpeta ui/: nada que sincronizar.');
  process.exit(0);
}
rmSync(destino, { recursive: true, force: true });
cpSync(origen, destino, { recursive: true, filter: (ruta) => !ruta.endsWith('.spec.ts') });
console.log(`ui sincronizada en ${destino}`);
