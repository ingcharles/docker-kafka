import type { ItemMenu } from './item-menu';

export interface GrupoMenu {
  nombre: string;
  etiqueta: string;
  icono?: string;
  items: ItemMenu[];
}
