import type { ImpuestoLinea } from './impuesto-linea';

export interface LineaCalculable {
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly descuento: number;
  readonly impuestos: readonly ImpuestoLinea[];
}
