/** Compra o ingreso de mercadería: recalcula el costo promedio. */
export interface DatosEntrada {
  /** Bodega donde entra; vacío = la bodega principal de la empresa. */
  readonly bodegaId: string;
  readonly cantidad: number | null;
  readonly costoUnitario: number | null;
  readonly referenciaDocumento: string;
  readonly motivo: string;
}
