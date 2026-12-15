/** Montos en dólares, ya redondeados a 2 decimales como se imprimen en el XML. */
export interface TotalesComprobante {
  readonly subtotalSinImpuestos: number;
  readonly totalDescuento: number;
  readonly totalIva: number;
  readonly totalIce: number;
  readonly totalIrbpnr: number;
  readonly importeTotal: number;
}
