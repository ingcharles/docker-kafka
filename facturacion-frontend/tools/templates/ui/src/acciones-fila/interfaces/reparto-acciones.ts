import type { AccionTabla } from './accion-tabla';

export interface RepartoAcciones<T> {
  directas: readonly AccionTabla<T>[];
  menu: readonly AccionTabla<T>[];
}
