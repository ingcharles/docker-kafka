import type { AccionTabla } from './accion';

const IDIOMA_DE_ORDEN = 'es';

/** Hasta este número de acciones se ven todas en la fila; con más, todas se agrupan en un solo botón con submenú. */
export const MAXIMO_ACCIONES_VISIBLES = 2;

export interface RepartoAcciones<T> {
  directas: readonly AccionTabla<T>[];
  menu: readonly AccionTabla<T>[];
}

/** Ordena las acciones por su etiqueta y decide si se pintan como botones sueltos o agrupadas en el menú de los tres puntos. */
export function repartirAcciones<T>(acciones: readonly AccionTabla<T>[]): RepartoAcciones<T> {
  const ordenadas = [...acciones].sort((una, otra) => una.etiqueta.localeCompare(otra.etiqueta, IDIOMA_DE_ORDEN));
  if (ordenadas.length <= MAXIMO_ACCIONES_VISIBLES) {
    return { directas: ordenadas, menu: [] };
  }
  return { directas: [], menu: ordenadas };
}
