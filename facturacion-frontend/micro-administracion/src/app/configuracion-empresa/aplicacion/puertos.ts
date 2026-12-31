// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { CatalogoAmbientes } from './interfaces/catalogo-ambientes';
import type { CatalogoRegimenesRimpe } from './interfaces/catalogo-regimenes-rimpe';
import type { RepositorioEmpresa } from './interfaces/repositorio-empresa';
import type { RepositorioEstablecimientos } from './interfaces/repositorio-establecimientos';
import type { RepositorioCertificado } from './interfaces/repositorio-certificado';
import type { Shell } from './interfaces/shell';
import type { RepositorioMiPlan } from './interfaces/repositorio-mi-plan';

import type { CatalogoTiposEstablecimiento } from './interfaces/catalogo-tipos-establecimiento';
import type { CatalogoAnchosTicket } from './interfaces/catalogo-anchos-ticket';
import type { CatalogoColoresRide } from './interfaces/catalogo-colores-ride';
import type { CatalogoColoresInterfaz } from './interfaces/catalogo-colores-interfaz';

export const CATALOGO_TIPOS_ESTABLECIMIENTO = new InjectionToken<CatalogoTiposEstablecimiento>('CatalogoTiposEstablecimiento');
export const REPOSITORIO_EMPRESA = new InjectionToken<RepositorioEmpresa>('RepositorioEmpresa');
export const REPOSITORIO_ESTABLECIMIENTOS = new InjectionToken<RepositorioEstablecimientos>('RepositorioEstablecimientos');
export const REPOSITORIO_CERTIFICADO = new InjectionToken<RepositorioCertificado>('RepositorioCertificado');

export const CATALOGO_AMBIENTES = new InjectionToken<CatalogoAmbientes>('CatalogoAmbientes');
export const CATALOGO_REGIMENES_RIMPE = new InjectionToken<CatalogoRegimenesRimpe>('CatalogoRegimenesRimpe');

export const REPOSITORIO_MI_PLAN = new InjectionToken<RepositorioMiPlan>('RepositorioMiPlan');

export const SHELL = new InjectionToken<Shell>('Shell');
export const CATALOGO_COLORES_RIDE = new InjectionToken<CatalogoColoresRide>('CatalogoColoresRide');
export const CATALOGO_ANCHOS_TICKET = new InjectionToken<CatalogoAnchosTicket>('CatalogoAnchosTicket');
export const CATALOGO_COLORES_INTERFAZ = new InjectionToken<CatalogoColoresInterfaz>('CatalogoColoresInterfaz');
