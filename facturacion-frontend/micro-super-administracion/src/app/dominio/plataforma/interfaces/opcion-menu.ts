/** Pantalla de un módulo; `permiso` es el que hace falta para verla. */
export interface OpcionMenu {
  modulo: string;
  ruta: string;
  etiqueta: string;
  orden: number;
  permiso: string;
  icono?: string | null;
}
