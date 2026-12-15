/** La rejilla de los formularios tiene 12 columnas; un campo ocupa entre 1 y 12. */
export const COLUMNAS_MAXIMAS = 12;
export const COLUMNAS_MINIMAS = 1;

/**
 * Columnas que ocupa un campo en un formulario en rejilla (`<ui-campo-texto columnas="12" />`). Acepta número o texto;
 * un valor ausente o inválido devuelve `undefined` y el campo usa el ancho por defecto del formulario.
 */
export function normalizarColumnas(valor: number | string | null | undefined): number | undefined {
  if (valor === null || valor === undefined || valor === '') {
    return undefined;
  }
  const numero = Math.trunc(Number(valor));
  if (!Number.isFinite(numero)) {
    return undefined;
  }
  return Math.min(COLUMNAS_MAXIMAS, Math.max(COLUMNAS_MINIMAS, numero));
}
