/** El RIDE en PDF de un comprobante (comprobantes-service); existe desde que el SRI lo autoriza. */
export interface LecturaRide {
  obtener(id: string): Promise<Blob>;
}
