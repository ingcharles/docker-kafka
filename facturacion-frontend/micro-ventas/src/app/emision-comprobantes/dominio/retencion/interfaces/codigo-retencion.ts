/** Fila vigente del catálogo de retenciones (Tabla 20 del SRI): el porcentaje que corresponde a cada código de un impuesto. */
export interface CodigoRetencion {
  readonly impuestoCodigo: string;
  readonly codigo: string;
  readonly descripcion: string;
  /** El porcentaje del código; si el código admite un rango, es el mínimo. */
  readonly porcentaje: number;
  /** Tope del rango cuando el SRI publica varios porcentajes para el código; null = el porcentaje es exactamente `porcentaje`. */
  readonly porcentajeMaximo: number | null;
  readonly predeterminado?: boolean;
}
