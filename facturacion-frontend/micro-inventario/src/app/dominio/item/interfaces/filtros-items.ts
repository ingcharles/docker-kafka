import type { TipoItem } from '../tipos/tipo-item';

/** Filtros del listado; vacíos = sin filtro. */
export interface FiltrosItems {
  readonly q?: string;
  readonly tipo?: TipoItem;
  readonly categoriaId?: string;
  readonly activo?: boolean;
  readonly stockBajo?: boolean;
}
