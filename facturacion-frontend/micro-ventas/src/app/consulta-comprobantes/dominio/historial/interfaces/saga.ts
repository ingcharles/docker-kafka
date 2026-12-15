import type { PasoSaga } from './paso-saga';

export interface Saga {
  readonly state: string;
  readonly failureReason: string | null;
  readonly reintentos: number;
  readonly steps: readonly PasoSaga[];
}
