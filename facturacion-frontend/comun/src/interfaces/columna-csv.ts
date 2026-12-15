export interface ColumnaCsv<T> {
  titulo: string;
  valor: (fila: T) => unknown;
}
