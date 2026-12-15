/** Corrección manual: suma o resta al costo promedio vigente. */
export interface DatosAjuste {
  /** Bodega que se corrige; vacío = la bodega principal de la empresa. */
  readonly bodegaId: string;
  readonly cantidad: number | null;
  readonly positivo: boolean;
  readonly motivo: string;
}
