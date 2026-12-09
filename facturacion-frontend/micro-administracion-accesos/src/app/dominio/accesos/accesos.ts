// Modelos y reglas puras de la administración de accesos (sin Angular ni HTTP).

/** Roles que se pueden dar dentro de una empresa. */
export const ROLES_EMPRESA = ['ADMIN', 'OPERADOR', 'LECTURA'] as const;
export type RolEmpresa = (typeof ROLES_EMPRESA)[number];

export type EfectoPermiso = 'CONCEDER' | 'DENEGAR';
export const EFECTOS_PERMISO: readonly EfectoPermiso[] = ['CONCEDER', 'DENEGAR'];

/** Usuario con acceso a una empresa. */
export interface Miembro {
  usuarioId: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
}

/** Hasta dónde puede emitir un usuario: vacío = sin restricción en ese nivel (todos los establecimientos / todos los puntos). */
export interface AlcanceMiembro {
  establecimiento: string;
  puntoEmision: string;
}

export const ALCANCE_SIN_RESTRICCION: AlcanceMiembro = { establecimiento: '', puntoEmision: '' };

/** Establecimiento de la empresa que se puede elegir como alcance (su `codigo` son 3 dígitos). */
export interface EstablecimientoEmpresa {
  id: string;
  codigo: string;
  direccion: string;
}

/** Punto de emisión de un establecimiento que se puede elegir como alcance. */
export interface PuntoEmisionEmpresa {
  id: string;
  codigo: string;
  descripcion: string | null;
}

export interface FiltroMiembros {
  q?: string;
  rol?: string;
}

/** Permiso agregado o quitado a un usuario sobre lo que da su rol. */
export interface Excepcion {
  permiso: string;
  descripcion: string;
  efecto: EfectoPermiso;
}

export interface Rol {
  codigo: string;
  descripcion: string;
  sistema: boolean;
  permisos: number;
}

export interface Permiso {
  codigo: string;
  modulo: string;
  accion: string;
  descripcion: string;
}

/** Un permiso del catálogo visto desde un rol: `asignado` dice si ese rol lo da. */
export interface PermisoDeRol {
  permiso: string;
  modulo: string;
  accion: string;
  descripcion: string;
  asignado: boolean;
}

export interface FiltroPermisosDeRol {
  asignado?: boolean;
}

export interface NuevoMiembro {
  email: string;
  rol: string;
}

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

/** Módulo del menú del shell: su icono y cuántas pantallas tiene. */
export interface ModuloMenu {
  codigo: string;
  etiqueta: string;
  orden: number;
  icono?: string | null;
  opciones: number;
}

/** Pantalla de un módulo; `permiso` es el que hace falta para verla. */
export interface OpcionMenu {
  modulo: string;
  ruta: string;
  etiqueta: string;
  orden: number;
  permiso: string;
  icono?: string | null;
}

export interface FiltroModulos {
  q?: string;
}

export interface DatosModulo {
  codigo: string;
  etiqueta: string;
  orden: number;
  icono: string;
}

export interface DatosOpcion {
  ruta: string;
  etiqueta: string;
  orden: number;
  permiso: string;
  icono: string;
}
