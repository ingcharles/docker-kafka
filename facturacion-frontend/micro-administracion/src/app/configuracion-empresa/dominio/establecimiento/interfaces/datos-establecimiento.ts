import type { TipoEstablecimiento } from '../tipos/tipo-establecimiento';

export interface DatosEstablecimiento {
  readonly codigo: string;
  readonly direccion: string;
  readonly tipo: TipoEstablecimiento;
  readonly activo: boolean;
}
