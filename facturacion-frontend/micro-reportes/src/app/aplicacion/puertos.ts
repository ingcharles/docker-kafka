// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DefinicionReporte, FiltrosReporte } from '../dominio/reporte/reporte';

/** Una fila de un reporte: sus campos los nombra la definición del reporte. */
export type FilaReporte = Readonly<Record<string, unknown>>;

/** Pide a la API una página de un reporte de la empresa activa (la del token: nunca se indica otro RUC). */
export interface LecturaReportes {
  listar(definicion: DefinicionReporte, filtros: FiltrosReporte, consulta: ConsultaPagina): Promise<Pagina<FilaReporte>>;
}

export const LECTURA_REPORTES = new InjectionToken<LecturaReportes>('LecturaReportes');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
