import type { TipoCategoria } from '../tipos/tipo-categoria';

export interface Categoria {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: TipoCategoria;
  readonly descripcion: string | null;
  readonly activa: boolean;
  readonly creadoEn: string;
}
