import type { ApiKey } from './api-key';

/** La API devuelve el valor una sola vez, al crearla. */
export interface ApiKeyCreada extends Omit<ApiKey, 'revocada'> {
  valor: string;
}
