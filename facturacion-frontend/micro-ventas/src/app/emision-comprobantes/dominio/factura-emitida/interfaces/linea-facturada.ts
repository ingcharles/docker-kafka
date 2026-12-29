/** Una línea de una factura ya emitida, como la devuelve su detalle: de ella parten la nota de crédito y la guía. */
export interface LineaFacturada {
  readonly itemId: string | null;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string | null;
  readonly descripcion: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly descuento: number | null;
  readonly impuestos: readonly { readonly codigo: string; readonly codigoPorcentaje: string }[];
}
