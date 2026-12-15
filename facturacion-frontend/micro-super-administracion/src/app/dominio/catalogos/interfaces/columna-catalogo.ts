import type { TipoColumna } from '../tipos/tipo-columna';

/** Columna de un catálogo tal como la describe la API (`GET /catalogos/{catalogo}/columnas`). */
export interface ColumnaCatalogo {
  nombre: string;
  tipo: TipoColumna;
  clave: boolean;
  requerido: boolean;
  maxLong: number;
  valorPorDefecto?: string | null;
}
