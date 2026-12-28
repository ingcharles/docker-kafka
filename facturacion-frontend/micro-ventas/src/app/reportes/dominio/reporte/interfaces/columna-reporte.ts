import type { FormatoColumna } from '../tipos/formato-columna';

export interface ColumnaReporte {
  readonly titulo: string;
  /** Campo del JSON de la API que trae el valor. */
  readonly campo: string;
  readonly formato: FormatoColumna;
  /** Para números que no se suman: un precio unitario o un conteo que repite comprobantes entre filas. */
  readonly sinTotal?: boolean;
}
