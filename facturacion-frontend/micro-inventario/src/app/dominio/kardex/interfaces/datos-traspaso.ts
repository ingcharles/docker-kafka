/** Mover existencia de una bodega a otra de la misma empresa, al costo promedio de la de origen. */
export interface DatosTraspaso {
  readonly bodegaOrigenId: string;
  readonly bodegaDestinoId: string;
  readonly cantidad: number | null;
  readonly motivo: string;
}
