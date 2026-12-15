import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DatosPlantilla } from '../../dominio/plantilla/interfaces/datos-plantilla';
import type { Plantilla } from '../../dominio/plantilla/interfaces/plantilla';
import type { TipoPlantilla } from '../../dominio/plantilla/tipos/tipo-plantilla';
import type { VariablePlantilla } from '../../dominio/plantilla/interfaces/variable-plantilla';
import type { VersionPlantilla } from '../../dominio/plantilla/interfaces/version-plantilla';

/** Consulta de las plantillas de la empresa activa (la del token: nunca se indica otro RUC). */
export interface LecturaPlantillas {
  listar(consulta: ConsultaPagina): Promise<Pagina<Plantilla>>;
  /** La plantilla propia del tipo, o null si la empresa no tiene (el correo sale con la de por defecto). */
  obtener(tipo: TipoPlantilla): Promise<Plantilla | null>;
  obtenerPorDefecto(tipo: TipoPlantilla): Promise<DatosPlantilla>;
  listarHistorial(tipo: TipoPlantilla, consulta: ConsultaPagina): Promise<Pagina<VersionPlantilla>>;
  /** Lista fija de variables: no se pagina. */
  listarVariables(): Promise<readonly VariablePlantilla[]>;
}
