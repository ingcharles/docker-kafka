import type { GrupoMenu } from './grupo-menu';

/** Lo que entrega la fuente del menú: los grupos y, si la API los calcula, los permisos efectivos del usuario. */
export interface ResultadoMenu {
  grupos: GrupoMenu[];
  permisos?: string[];
}
