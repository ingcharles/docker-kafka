import type { CambiosItem } from './cambios-item';
import type { TipoItem } from '../tipos/tipo-item';

/** Ítem nuevo: además de lo editable, el tipo, los códigos y el stock con el que empieza. Todo ítem nuevo empieza activo:
 * la API no recibe el estado al crear, solo al actualizar. */
export interface DatosItem extends CambiosItem {
  readonly tipo: TipoItem;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string;
  /** Bodega donde entra la cantidad inicial; vacío = la bodega principal de la empresa. */
  readonly bodegaId: string;
  readonly cantidadInicial: number | null;
  readonly costoInicial: number | null;
}
