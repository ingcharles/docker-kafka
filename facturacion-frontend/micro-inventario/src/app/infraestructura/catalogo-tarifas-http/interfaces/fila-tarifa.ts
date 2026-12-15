/** Fila del catálogo tal como la devuelve la API: columnas con el nombre de la tabla. */
export interface FilaTarifa {
  readonly impuesto_codigo: string;
  readonly codigo_porcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
}
