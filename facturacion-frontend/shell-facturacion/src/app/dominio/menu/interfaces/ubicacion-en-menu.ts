import type { OpcionMenu } from './opcion-menu';

/** Dónde está una pantalla en el menú: las carpetas que la contienen (de la de primer nivel a la más cercana) y la pantalla. */
export interface UbicacionEnMenu {
  carpetas: OpcionMenu[];
  pantalla: OpcionMenu;
}
