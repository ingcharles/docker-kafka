// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños: lectura y escritura separadas.
import { InjectionToken } from '@angular/core';
import type { LecturaClientes } from './interfaces/lectura-clientes';
import type { EscrituraClientes } from './interfaces/escritura-clientes';
import type { CatalogoTiposIdentificacion } from './interfaces/catalogo-tipos-identificacion';
import type { Shell } from './interfaces/shell';

export const CATALOGO_TIPOS_IDENTIFICACION = new InjectionToken<CatalogoTiposIdentificacion>('CatalogoTiposIdentificacion');
export const LECTURA_CLIENTES = new InjectionToken<LecturaClientes>('LecturaClientes');
export const ESCRITURA_CLIENTES = new InjectionToken<EscrituraClientes>('EscrituraClientes');

export const SHELL = new InjectionToken<Shell>('Shell');
