import type { DatosPlantilla } from '../../dominio/plantilla/interfaces/datos-plantilla';
import type { TipoPlantilla } from '../../dominio/plantilla/tipos/tipo-plantilla';
import type { VistaPrevia } from '../../dominio/plantilla/interfaces/vista-previa';

/** Cambios sobre las plantillas (la API exige rol ADMIN) y la vista previa, que no guarda nada. */
export interface EscrituraPlantillas {
  armarVistaPrevia(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<VistaPrevia>;
  guardar(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<void>;
  eliminar(tipo: TipoPlantilla): Promise<void>;
}
