/** Fila del catálogo de retenciones tal como la devuelve la API: el porcentaje llega como texto. */
export interface FilaRetencion {
  readonly impuesto_codigo: string;
  readonly codigo: string;
  readonly descripcion: string;
  readonly porcentaje: string | number;
}
