// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { RepositorioEmpresa } from './interfaces/repositorio-empresa';
import type { RepositorioEstablecimientos } from './interfaces/repositorio-establecimientos';
import type { RepositorioCertificado } from './interfaces/repositorio-certificado';
import type { Shell } from './interfaces/shell';

export const REPOSITORIO_EMPRESA = new InjectionToken<RepositorioEmpresa>('RepositorioEmpresa');
export const REPOSITORIO_ESTABLECIMIENTOS = new InjectionToken<RepositorioEstablecimientos>('RepositorioEstablecimientos');
export const REPOSITORIO_CERTIFICADO = new InjectionToken<RepositorioCertificado>('RepositorioCertificado');

export const SHELL = new InjectionToken<Shell>('Shell');
