import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';

/**
 * Emitir un tipo de comprobante. Cada tipo (factura, nota de crédito...) es una estrategia con su propio token: agregar
 * uno no toca a los demás. La clave de idempotencia evita duplicados si se reintenta tras un corte de red.
 */
export interface EmisionComprobante<S> {
  emitir(solicitud: S, claveIdempotencia: string): Promise<ComprobanteEmitido>;
}
