import type { TipoEstablecimiento } from '../tipos/tipo-establecimiento';

export interface Establecimiento {
  readonly id: string;
  readonly codigo: string;
  readonly direccion: string;
  readonly tipo: TipoEstablecimiento;
  readonly activo: boolean;
}
