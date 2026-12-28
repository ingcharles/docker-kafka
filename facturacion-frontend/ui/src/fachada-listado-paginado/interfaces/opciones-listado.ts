export interface OpcionesListado {
  /** Reunir todas las filas de cada consulta para que la tabla muestre totales. */
  conTotales?: boolean;
  limite?: number;
  /** Orden inicial en el formato de la API: `campo,asc` o `campo,desc`. */
  orden?: string;
}
