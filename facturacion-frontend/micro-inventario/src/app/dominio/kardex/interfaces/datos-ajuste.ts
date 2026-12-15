/** Corrección manual: suma o resta al costo promedio vigente. */
export interface DatosAjuste {
  readonly cantidad: number | null;
  readonly positivo: boolean;
  readonly motivo: string;
}
