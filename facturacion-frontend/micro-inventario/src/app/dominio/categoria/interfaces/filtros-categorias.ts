import type { TipoCategoria } from '../tipos/tipo-categoria';

export interface FiltrosCategorias {
  readonly q?: string;
  readonly tipo?: TipoCategoria;
  readonly activa?: boolean;
}
