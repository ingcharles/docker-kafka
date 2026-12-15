/** Ítem activo de inventario que se puede vender: la línea copia sus datos y su clasificación tributaria. */
export interface ItemVendible {
  readonly id: string;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string | null;
  readonly codigoIrbpnr: string | null;
}
