import type { TipoCategoria } from '../tipos/tipo-categoria';

/** Toda categoría nueva empieza activa: la API recibe el estado solo al actualizar. */
export interface DatosCategoria {
  readonly nombre: string;
  readonly tipo: TipoCategoria;
  readonly descripcion: string;
  readonly activa: boolean;
}
