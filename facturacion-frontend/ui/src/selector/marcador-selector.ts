import type { MarcadorCalculado } from './interfaces/marcador-calculado';
import type { OpcionSelector } from './interfaces/opcion-selector';

export const MARCADOR_POR_OMISION = 'Seleccione...';
const VALOR_VACIO = '';

/**
 * Decide la primera fila de un combo. Con `marcador` explícito es una fila elegible (por ejemplo «Sin unidad»: dejar el campo vacío es una
 * respuesta válida). Sin él, si la lista ya trae su propia fila vacía («Todos») no se agrega otra; en los demás casos se muestra
 * «Seleccione...» como indicación, sin poder volver a elegirla.
 */
export function calcularMarcador(marcador: string | undefined, opciones: readonly OpcionSelector[]): MarcadorCalculado | null {
  if (marcador !== undefined) {
    return { texto: marcador, elegible: true };
  }
  if (opciones.some((opcion) => opcion.valor === VALOR_VACIO)) {
    return null;
  }
  return { texto: MARCADOR_POR_OMISION, elegible: false };
}
