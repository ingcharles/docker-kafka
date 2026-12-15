import type { Saga } from './saga';
import type { EnvioSri } from './envio-sri';
import type { Notificacion } from './notificacion';

/** Lo que se sabe de cada servicio; null si ese servicio todavía no lo tiene (o nunca lo tendrá). */
export interface Historial {
  readonly saga: Saga | null;
  readonly envio: EnvioSri | null;
  readonly notificacion: Notificacion | null;
}
