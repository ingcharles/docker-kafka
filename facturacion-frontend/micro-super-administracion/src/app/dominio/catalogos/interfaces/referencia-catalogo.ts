/** De qué otro catálogo salen los valores permitidos de una columna (lo dice la API). */
export interface ReferenciaCatalogo {
  catalogo: string;
  columnaValor: string;
  columnaTexto: string;
  /** Columnas que además deben valer esto en las filas que se ofrecen. */
  filtro: Readonly<Record<string, string>>;
}
