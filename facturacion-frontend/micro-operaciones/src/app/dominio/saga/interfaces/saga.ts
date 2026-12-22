import type { PasoSaga } from './paso-saga';

/** La saga de emisión de un comprobante (SagaResponse del orquestador). */
export interface Saga {
  readonly comprobanteId: string;
  readonly state: string;
  readonly empresaRuc: string;
  readonly claveAcceso: string | null;
  readonly ambiente: string | null;
  readonly failureReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly reintentos: number;
  readonly reintentosNotificacion: number;
  readonly steps: readonly PasoSaga[];
}
