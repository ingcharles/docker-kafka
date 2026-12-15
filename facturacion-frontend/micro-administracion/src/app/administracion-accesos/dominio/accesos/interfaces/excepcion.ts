import type { EfectoPermiso } from '../tipos/efecto-permiso';

/** Permiso agregado o quitado a un usuario sobre lo que da su rol. */
export interface Excepcion {
  permiso: string;
  descripcion: string;
  efecto: EfectoPermiso;
}
