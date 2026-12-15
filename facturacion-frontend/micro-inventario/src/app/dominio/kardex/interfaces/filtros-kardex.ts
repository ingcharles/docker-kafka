import type { TipoMovimiento } from '../tipos/tipo-movimiento';

export interface FiltrosKardex {
  readonly bodegaId?: string;
  readonly tipoMovimiento?: TipoMovimiento;
  readonly desde?: string;
  readonly hasta?: string;
}
