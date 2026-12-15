export interface ColumnaTabla<T> {
  titulo: string;
  valor: (fila: T) => unknown;
  /** Campo de la API por el que se ordena al pulsar el título; sin él la columna no ordena. */
  campoOrden?: string;
}
