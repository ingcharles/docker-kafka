/** Fila vigente del catálogo de retenciones (Tabla 20 del SRI): el porcentaje que corresponde a cada código de un impuesto. */
export interface CodigoRetencion {
  readonly impuestoCodigo: string;
  readonly codigo: string;
  readonly descripcion: string;
  readonly porcentaje: number;
}
