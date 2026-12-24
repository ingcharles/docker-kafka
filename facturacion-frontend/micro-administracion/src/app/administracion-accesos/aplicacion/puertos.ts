// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import type { CatalogoEfectosPermiso } from './interfaces/catalogo-efectos-permiso';
import { InjectionToken } from '@angular/core';
import type { RepositorioMiembros } from './interfaces/repositorio-miembros';
import type { RepositorioSedes } from './interfaces/repositorio-sedes';
import type { RepositorioExcepciones } from './interfaces/repositorio-excepciones';
import type { RepositorioCatalogo } from './interfaces/repositorio-catalogo';
import type { Shell } from './interfaces/shell';

export const REPOSITORIO_MIEMBROS = new InjectionToken<RepositorioMiembros>('RepositorioMiembros');
export const REPOSITORIO_SEDES = new InjectionToken<RepositorioSedes>('RepositorioSedes');
export const REPOSITORIO_EXCEPCIONES = new InjectionToken<RepositorioExcepciones>('RepositorioExcepciones');
export const CATALOGO_EFECTOS_PERMISO = new InjectionToken<CatalogoEfectosPermiso>('CatalogoEfectosPermiso');
export const REPOSITORIO_CATALOGO = new InjectionToken<RepositorioCatalogo>('RepositorioCatalogo');

export const SHELL = new InjectionToken<Shell>('Shell');
