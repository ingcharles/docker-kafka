// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { LecturaReportes } from './interfaces/lectura-reportes';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { LecturaSedes } from './interfaces/lectura-sedes';
import type { Shell } from './interfaces/shell';

export const LECTURA_REPORTES = new InjectionToken<LecturaReportes>('LecturaReportes');

export const CATALOGO_TIPOS_COMPROBANTE = new InjectionToken<CatalogoTiposComprobante>('CatalogoTiposComprobante');

export const LECTURA_SEDES = new InjectionToken<LecturaSedes>('LecturaSedes');

export const SHELL = new InjectionToken<Shell>('Shell');
