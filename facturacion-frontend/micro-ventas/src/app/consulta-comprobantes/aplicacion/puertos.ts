// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad.
import type { CatalogoEstadosComprobante } from './interfaces/catalogo-estados-comprobante';
import { InjectionToken } from '@angular/core';
import type { CatalogosHistorial } from './interfaces/catalogos-historial';
import type { LecturaComprobantes } from './interfaces/lectura-comprobantes';
import type { LecturaHistorial } from './interfaces/lectura-historial';
import type { DescargaComprobantes } from './interfaces/descarga-comprobantes';
import type { AccionesComprobante } from './interfaces/acciones-comprobante';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { Shell } from './interfaces/shell';

export const CATALOGO_ESTADOS_COMPROBANTE = new InjectionToken<CatalogoEstadosComprobante>('CatalogoEstadosComprobante');
export const CATALOGO_TIPOS_COMPROBANTE = new InjectionToken<CatalogoTiposComprobante>('CatalogoTiposComprobante');
export const LECTURA_COMPROBANTES = new InjectionToken<LecturaComprobantes>('LecturaComprobantes');
export const LECTURA_HISTORIAL = new InjectionToken<LecturaHistorial>('LecturaHistorial');
export const DESCARGA_COMPROBANTES = new InjectionToken<DescargaComprobantes>('DescargaComprobantes');
export const ACCIONES_COMPROBANTE = new InjectionToken<AccionesComprobante>('AccionesComprobante');

export const CATALOGOS_HISTORIAL = new InjectionToken<CatalogosHistorial>('CatalogosHistorial');

export const SHELL = new InjectionToken<Shell>('Shell');
