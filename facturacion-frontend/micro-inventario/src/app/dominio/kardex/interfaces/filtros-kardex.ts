import type { TipoMovimiento } from '../tipos/tipo-movimiento';

export interface FiltrosKardex {
  readonly tipoMovimiento?: TipoMovimiento;
  readonly desde?: string;
  readonly hasta?: string;
}
