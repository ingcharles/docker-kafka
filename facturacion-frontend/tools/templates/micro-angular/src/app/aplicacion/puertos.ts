// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { RepositorioRegistros } from './interfaces/repositorio-registros';
import type { Shell } from './interfaces/shell';

export const REPOSITORIO_REGISTROS = new InjectionToken<RepositorioRegistros>('RepositorioRegistros');

export const SHELL = new InjectionToken<Shell>('Shell');
