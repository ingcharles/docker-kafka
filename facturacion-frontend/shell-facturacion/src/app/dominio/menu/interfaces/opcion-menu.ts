/**
 * Una opción del menú. Con `ruta` es una pantalla (se abre en `/<modulo>/<ruta>`); sin ella es una carpeta que contiene más
 * opciones, a cualquier profundidad.
 */
export interface OpcionMenu {
  codigo: string;
  etiqueta: string;
  /** Nombre del icono (catálogo de la librería ui); lo define la base de datos. */
  icono?: string;
  /** Módulo de la pantalla; sin él, el código de la carpeta de primer nivel. */
  modulo?: string;
  ruta?: string;
  permiso?: string;
  opciones: OpcionMenu[];
}
