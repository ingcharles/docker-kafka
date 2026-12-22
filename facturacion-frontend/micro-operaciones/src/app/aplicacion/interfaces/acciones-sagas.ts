/** Lo que se puede hacer sobre las sagas: recuperar una atascada y reenviar los correos fallidos. */
export interface AccionesSagas {
  reintentar(comprobanteId: string): Promise<void>;
  /** Cuántas sagas se mandaron a reenviar su correo (hasta `limite` por llamada). */
  reenviarCorreosFallidos(limite: number): Promise<number>;
}
