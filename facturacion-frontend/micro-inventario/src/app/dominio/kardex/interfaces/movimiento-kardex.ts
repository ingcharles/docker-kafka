import type { TipoMovimiento } from '../tipos/tipo-movimiento';

export interface MovimientoKardex {
  readonly id: string;
  readonly bodegaId: string;
  readonly tipoMovimiento: TipoMovimiento;
  readonly cantidad: number;
  readonly costoUnitario: number | null;
  readonly cantidadSaldo: number;
  readonly costoPromedioSaldo: number;
  readonly valorSaldo: number;
  readonly referenciaDocumento: string | null;
  readonly motivo: string | null;
  readonly creadoEn: string;
}
