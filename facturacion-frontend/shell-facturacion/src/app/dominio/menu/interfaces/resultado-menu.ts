import type { OpcionMenu } from './opcion-menu';

/** Lo que entrega la fuente del menú: las opciones de primer nivel y, si la API los calcula, los permisos efectivos del usuario. */
export interface ResultadoMenu {
  menu: OpcionMenu[];
  permisos?: string[];
}
