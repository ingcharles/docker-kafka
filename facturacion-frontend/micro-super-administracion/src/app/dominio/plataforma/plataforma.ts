// Modelos de la administración de la plataforma (roles, menú); sin Angular ni HTTP. Los catálogos del SRI están en ../catalogos.

export interface Rol {
  codigo: string;
  descripcion: string;
  sistema: boolean;
  permisos: number;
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

export interface Permiso {
  codigo: string;
  modulo: string;
  accion: string;
  descripcion: string;
}
