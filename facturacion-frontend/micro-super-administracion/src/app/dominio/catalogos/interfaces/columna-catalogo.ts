import type { TipoColumna } from '../tipos/tipo-columna';
import type { ReferenciaCatalogo } from './referencia-catalogo';

/** Columna de un catálogo tal como la describe la API (`GET /catalogos/{catalogo}/columnas`). */
export interface ColumnaCatalogo {
  nombre: string;
  tipo: TipoColumna;
  clave: boolean;
  requerido: boolean;
  maxLong: number;
  valorPorDefecto?: string | null;
  referencia?: ReferenciaCatalogo | null;
  /** Valores permitidos cuando son una lista fija de la API. */
  opciones?: readonly string[] | null;
}
