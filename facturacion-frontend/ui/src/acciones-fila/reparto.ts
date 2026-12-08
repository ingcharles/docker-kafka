import type { AccionTabla } from './accion';

/** Hasta este número de acciones se ven todas en la fila; con más, todas se agrupan en un solo botón con submenú. */
export const MAXIMO_ACCIONES_VISIBLES = 2;

export interface RepartoAcciones<T> {
  directas: readonly AccionTabla<T>[];
  menu: readonly AccionTabla<T>[];
}

/** Decide si las acciones se pintan como botones sueltos o agrupadas en el menú de los tres puntos. */
export function repartirAcciones<T>(acciones: readonly AccionTabla<T>[]): RepartoAcciones<T> {
  if (acciones.length <= MAXIMO_ACCIONES_VISIBLES) {
    return { directas: acciones, menu: [] };
  }
  return { directas: [], menu: acciones };
}
