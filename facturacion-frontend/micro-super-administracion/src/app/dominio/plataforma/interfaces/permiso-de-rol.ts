/** Un permiso del catálogo visto desde un rol: `asignado` dice si ese rol lo da. */
export interface PermisoDeRol {
  permiso: string;
  modulo: string;
  accion: string;
  descripcion: string;
  asignado: boolean;
}
