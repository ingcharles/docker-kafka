/** Compra o ingreso de mercadería: recalcula el costo promedio. */
export interface DatosEntrada {
  readonly cantidad: number | null;
  readonly costoUnitario: number | null;
  readonly referenciaDocumento: string;
  readonly motivo: string;
}
