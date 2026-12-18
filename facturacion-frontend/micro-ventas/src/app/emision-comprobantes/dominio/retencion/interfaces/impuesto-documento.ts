/** Un impuesto del documento sustento (IVA, ICE...): su tarifa sale del catálogo al elegirla. */
export interface ImpuestoDocumento {
  /** Identifica el impuesto dentro de su documento en la pantalla. */
  readonly clave: number;
  readonly impuestoCodigo: string;
  readonly codigoPorcentaje: string;
  readonly base: number | null;
  /** Porcentaje de la tarifa elegida; null mientras no se elige. */
  readonly tarifa: number | null;
}
