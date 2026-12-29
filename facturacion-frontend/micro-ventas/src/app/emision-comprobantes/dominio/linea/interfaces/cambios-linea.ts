/** Lo que el usuario edita en una línea. */
export interface CambiosLinea {
  readonly codigoPrincipal: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly precioUnitario: number | null;
  readonly descuento: number | null;
  readonly codigoPorcentajeIva: string;
  readonly devuelveInventario?: boolean;
}
