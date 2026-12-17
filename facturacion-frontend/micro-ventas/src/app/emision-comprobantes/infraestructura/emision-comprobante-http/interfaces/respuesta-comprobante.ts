/** Lo que se usa de ComprobanteResponse. */
export interface RespuestaComprobante {
  readonly id: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
  readonly secuencial: string;
  readonly estado: string;
  readonly importeTotal: number;
}
