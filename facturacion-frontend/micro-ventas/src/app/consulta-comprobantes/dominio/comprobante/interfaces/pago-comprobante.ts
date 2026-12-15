export interface PagoComprobante {
  readonly formaPago: string;
  readonly total: number;
  readonly plazo: string | null;
  readonly unidadTiempo: string | null;
}
