// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { Registro } from '../dominio/registro/registro';

export interface RepositorioRegistros {
  listar(): Promise<Registro[]>;
  crear(nombre: string): Promise<Registro>;
}

export const REPOSITORIO_REGISTROS = new InjectionToken<RepositorioRegistros>('RepositorioRegistros');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
