import type { DatosPlantilla } from './datos-plantilla';
import type { AccionVersion } from '../tipos/accion-version';

/** Versión anterior de una plantilla, en el historial. */
export interface VersionPlantilla extends DatosPlantilla {
  readonly version: number;
  readonly accion: AccionVersion;
  readonly registradoEn: string;
}
