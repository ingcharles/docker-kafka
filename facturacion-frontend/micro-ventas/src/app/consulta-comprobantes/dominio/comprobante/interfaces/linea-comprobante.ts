import type { ImpuestoLinea } from './impuesto-linea';

export interface LineaComprobante {
  readonly id: string;
  readonly codigoPrincipal: string;
  readonly descripcion: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly descuento: number;
  readonly precioTotalSinImpuesto: number;
  readonly impuestos: readonly ImpuestoLinea[];
}
