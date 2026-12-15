import type { CambiosItem } from '../../dominio/item/interfaces/cambios-item';
import type { DatosItem } from '../../dominio/item/interfaces/datos-item';

export interface EscrituraItems {
  /** La API pide el RUC en el cuerpo y lo compara con el del token. */
  crear(ruc: string, datos: DatosItem): Promise<void>;
  actualizar(id: string, cambios: CambiosItem): Promise<void>;
}
