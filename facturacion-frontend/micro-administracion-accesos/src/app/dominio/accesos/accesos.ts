// Modelos y reglas puras de la administración de accesos (sin Angular ni HTTP).

/** Roles que se pueden dar dentro de una empresa. */
export const ROLES_EMPRESA = ['ADMIN', 'OPERADOR', 'LECTURA'] as const;
export type RolEmpresa = (typeof ROLES_EMPRESA)[number];

export type EfectoPermiso = 'CONCEDER' | 'DENEGAR';
export const EFECTOS_PERMISO: readonly EfectoPermiso[] = ['CONCEDER', 'DENEGAR'];

/** Persona con acceso a una empresa. */
export interface Miembro {
  usuarioId: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
}

export interface FiltroMiembros {
  q?: string;
  rol?: string;
}

/** Permiso agregado o quitado a una persona sobre lo que da su rol. */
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

export function describirMiembro(miembro: Pick<Miembro, 'nombres' | 'apellidos' | 'email'>): string {
  const nombre = `${miembro.nombres} ${miembro.apellidos}`.trim();
  return nombre ? `${nombre} (${miembro.email})` : miembro.email;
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
