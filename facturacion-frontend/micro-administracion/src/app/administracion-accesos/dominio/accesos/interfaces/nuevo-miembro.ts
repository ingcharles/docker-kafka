import type { AlcanceMiembro } from './alcance-miembro';

export interface NuevoMiembro {
  email: string;
  rol: string;
  /** Hasta dónde puede emitir; vacío en un nivel = sin restricción. */
  alcance: AlcanceMiembro;
}
