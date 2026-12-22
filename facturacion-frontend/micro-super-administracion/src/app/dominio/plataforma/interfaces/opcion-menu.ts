/** Nodo del árbol del menú: con `modulo`, `ruta` y `permiso` es una pantalla; sin ellos, una carpeta que agrupa a otras. */
export interface OpcionMenu {
  codigo: string;
  padre?: string | null;
  modulo?: string | null;
  ruta?: string | null;
  etiqueta: string;
  orden: number;
  permiso?: string | null;
  icono?: string | null;
  hijos: number;
}
