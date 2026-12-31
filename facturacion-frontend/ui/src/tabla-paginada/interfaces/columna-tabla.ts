export interface ColumnaTabla<T> {
  titulo: string;
  valor: (fila: T) => unknown;
  /** Campo de la API por el que se ordena al pulsar el título; sin él la columna no ordena. */
  campoOrden?: string;
  /** Cantidades y dinero: la columna (título, celdas y total) se alinea a la derecha. */
  numerica?: boolean;
  /** Con él la tabla lleva una fila de totales: recibe todas las filas del listado, no solo las de la página. */
  total?: (filas: readonly T[]) => unknown;
}
