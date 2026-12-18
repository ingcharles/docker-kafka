/** Una retención sobre el documento sustento: el impuesto que se retiene, su código y la base. El valor se calcula. */
export interface LineaRetencion {
  /** Identifica la retención dentro de su documento en la pantalla. */
  readonly clave: number;
  /** Impuesto retenido (Tabla 16: renta, IVA, ISD). */
  readonly impuestoCodigo: string;
  readonly codigoRetencion: string;
  readonly base: number | null;
  /** Porcentaje a retener: el del catálogo, o el que se escribe cuando el impuesto no tiene códigos cargados (renta). */
  readonly porcentaje: number | null;
}
