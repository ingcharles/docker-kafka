// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { RepositorioRoles } from './interfaces/repositorio-roles';
import type { RepositorioEmpresas } from './interfaces/repositorio-empresas';
import type { RepositorioMenu } from './interfaces/repositorio-menu';
import type { RepositorioCatalogosSri } from './interfaces/repositorio-catalogos-sri';
import type { Shell } from './interfaces/shell';
import type { RepositorioSuscripciones } from './interfaces/repositorio-suscripciones';

export const REPOSITORIO_CATALOGOS_SRI = new InjectionToken<RepositorioCatalogosSri>('RepositorioCatalogosSri');

export const REPOSITORIO_EMPRESAS = new InjectionToken<RepositorioEmpresas>('RepositorioEmpresas');
export const REPOSITORIO_ROLES = new InjectionToken<RepositorioRoles>('RepositorioRoles');
export const REPOSITORIO_MENU = new InjectionToken<RepositorioMenu>('RepositorioMenu');

export const REPOSITORIO_SUSCRIPCIONES = new InjectionToken<RepositorioSuscripciones>('RepositorioSuscripciones');

export const SHELL = new InjectionToken<Shell>('Shell');
