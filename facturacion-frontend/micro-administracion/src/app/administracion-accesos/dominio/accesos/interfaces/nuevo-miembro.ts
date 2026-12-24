import type { AlcanceMiembro } from './alcance-miembro';

export interface NuevoMiembro {
  email: string;
  /** Solo para crear la cuenta si el correo aún no tiene una. */
  nombres: string;
  apellidos: string;
  rol: string;
  /** Hasta dónde puede emitir; vacío en un nivel = sin restricción. */
  alcance: AlcanceMiembro;
}
