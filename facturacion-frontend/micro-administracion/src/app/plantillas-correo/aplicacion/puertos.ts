// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { LecturaPlantillas } from './interfaces/lectura-plantillas';
import type { EscrituraPlantillas } from './interfaces/escritura-plantillas';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { Shell } from './interfaces/shell';

export const CATALOGO_TIPOS_COMPROBANTE = new InjectionToken<CatalogoTiposComprobante>('CatalogoTiposComprobante');
export const LECTURA_PLANTILLAS = new InjectionToken<LecturaPlantillas>('LecturaPlantillas');
export const ESCRITURA_PLANTILLAS = new InjectionToken<EscrituraPlantillas>('EscrituraPlantillas');

export const SHELL = new InjectionToken<Shell>('Shell');
