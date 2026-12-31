import type { ElementoCatalogo } from './interfaces/elemento-catalogo';
import type { FilaCatalogo } from './tipos/fila-catalogo';
// Catálogos que viven en la base de datos (tipos de comprobante, de identificación, roles...): las pantallas los piden a la API
// y no los escriben a mano. Aquí solo está la forma común de un elemento y cómo se arma desde las filas que devuelve la API.

const COLUMNA_ACTIVO = 'activo';
const COLUMNA_PREDETERMINADO = 'predeterminado';

/** La marca de una fila, para copiarla al elemento; las que no la tienen no ganan ninguna propiedad. */
export function copiarPredeterminado(fila: object): { predeterminado?: true } {
  return (fila as Record<string, unknown>)[COLUMNA_PREDETERMINADO] === true ? { predeterminado: true } : {};
}

/** El elemento que el catálogo marca como predeterminado, si hay alguno. */
export function buscarPredeterminado<T extends { readonly predeterminado?: boolean }>(elementos: readonly T[]): T | undefined {
  return elementos.find((elemento) => elemento.predeterminado);
}

/** Toma de cada fila activa la columna del valor y la del texto, en el orden en que llegan. */
export function convertirAElementosCatalogo(filas: readonly FilaCatalogo[], columnaValor: string, columnaTexto: string): readonly ElementoCatalogo[] {
  return filas
    .filter((fila) => fila[COLUMNA_ACTIVO] !== false && fila[columnaValor] != null)
    .map((fila) => ({ valor: String(fila[columnaValor]), texto: String(fila[columnaTexto]), ...copiarPredeterminado(fila) }));
}

/** El texto que se muestra de un valor; si el catálogo no lo trae (desactivado o aún sin cargar) se muestra el valor tal cual. */
export function obtenerTextoCatalogo(elementos: readonly ElementoCatalogo[], valor: string): string {
  return elementos.find((elemento) => elemento.valor === valor)?.texto ?? valor;
}
