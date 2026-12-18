/** Fila del catálogo de retenciones tal como la devuelve la API: los porcentajes llegan como texto. */
export interface FilaRetencion {
  readonly impuesto_codigo: string;
  readonly codigo: string;
  readonly descripcion: string;
  readonly porcentaje: string | number;
  readonly porcentaje_maximo: string | number | null;
}
