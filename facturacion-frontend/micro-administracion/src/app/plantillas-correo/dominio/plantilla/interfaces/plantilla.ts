import type { DatosPlantilla } from './datos-plantilla';
import type { TipoPlantilla } from '../tipos/tipo-plantilla';

/** Plantilla propia guardada. */
export interface Plantilla extends DatosPlantilla {
  readonly id: string;
  readonly tipoComprobante: TipoPlantilla;
  readonly version: number;
  readonly creadoEn: string;
  readonly actualizadoEn: string;
}
