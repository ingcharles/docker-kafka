import type { AccionTabla } from './accion';

/** Hasta este número de acciones se ven todas en la fila; con más, la primera queda a la vista y el resto va al menú. */
export const MAXIMO_ACCIONES_VISIBLES = 2;

export interface RepartoAcciones<T> {
  directas: readonly AccionTabla<T>[];
  menu: readonly AccionTabla<T>[];
}

/** Decide qué acciones se pintan como botón y cuáles van en el menú de los tres puntos. */
export function repartirAcciones<T>(acciones: readonly AccionTabla<T>[]): RepartoAcciones<T> {
  if (acciones.length <= MAXIMO_ACCIONES_VISIBLES) {
    return { directas: acciones, menu: [] };
  }
  return { directas: acciones.slice(0, 1), menu: acciones.slice(1) };
}
