/** Lo que se puede cambiar de un ítem: el tipo y los códigos no cambian una vez creado. */
export interface CambiosItem {
  readonly categoriaId: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number | null;
  readonly unidadMedida: string;
  readonly stockMinimo: number | null;
  readonly activo: boolean;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string;
  readonly codigoIrbpnr: string;
}
