import type { EfectoPermiso } from './tipos/efecto-permiso';
import type { Miembro } from './interfaces/miembro';
import type { AlcanceMiembro } from './interfaces/alcance-miembro';
// Modelos y reglas puras de la administración de accesos (sin Angular ni HTTP).

/** Roles que se pueden dar dentro de una empresa. */
export const ROLES_EMPRESA = ['ADMIN', 'OPERADOR', 'LECTURA'] as const;
export const EFECTOS_PERMISO: readonly EfectoPermiso[] = ['CONCEDER', 'DENEGAR'];

export const ALCANCE_SIN_RESTRICCION: AlcanceMiembro = { establecimiento: '', puntoEmision: '' };

export const TEXTO_SIN_RESTRICCION = 'Todos los establecimientos';

export function describirMiembro(miembro: Pick<Miembro, 'nombres' | 'apellidos' | 'email'>): string {
  const nombre = `${miembro.nombres} ${miembro.apellidos}`.trim();
  return nombre ? `${nombre} (${miembro.email})` : miembro.email;
}

export function obtenerAlcance(miembro: Pick<Miembro, 'establecimiento' | 'puntoEmision'>): AlcanceMiembro {
  return { establecimiento: miembro.establecimiento ?? '', puntoEmision: miembro.puntoEmision ?? '' };
}

export function describirAlcance(miembro: Pick<Miembro, 'establecimiento' | 'puntoEmision'>): string {
  const { establecimiento, puntoEmision } = obtenerAlcance(miembro);
  if (establecimiento === '') {
    return TEXTO_SIN_RESTRICCION;
  }
  return puntoEmision === '' ? `Establecimiento ${establecimiento}` : `Establecimiento ${establecimiento} · punto ${puntoEmision}`;
}

export function describirEfecto(efecto: EfectoPermiso): string {
  return efecto === 'CONCEDER' ? 'Agrega el permiso' : 'Quita el permiso';
}
