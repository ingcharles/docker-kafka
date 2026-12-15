import type { DatosPlantilla } from '../../../dominio/plantilla/interfaces/datos-plantilla';
import type { TipoPlantilla } from '../../../dominio/plantilla/tipos/tipo-plantilla';

/** Lo que está abierto en el editor: el tipo, si la empresa ya tenía plantilla propia y el texto a editar. */
export interface Edicion {
  readonly tipo: TipoPlantilla;
  /** true si la empresa no tenía plantilla propia de este tipo: se parte de la de por defecto. */
  readonly nueva: boolean;
  readonly version: number | null;
  readonly datos: DatosPlantilla;
}
