/**
 * Abreviaturas que prefijan el `id` de cada tipo de control (`btn-guardar`, `txt-nombres`…). El prefijo lo pone el
 * componente: las pantallas solo indican la parte propia (`identificador="guardar"`).
 */
export const PREFIJO_BOTON = 'btn';
export const PREFIJO_CAMPO_TEXTO = 'txt';
export const PREFIJO_AREA_TEXTO = 'txa';
export const PREFIJO_CAMPO_ARCHIVO = 'fil';
export const PREFIJO_SELECTOR = 'sel';
export const PREFIJO_CAMPO_CONTRASENA = 'pwd';
export const PREFIJO_TABLA = 'tbl';
export const PREFIJO_ACCIONES_FILA = 'acf';
export const PREFIJO_DIALOGO = 'dlg';

const contadores = new Map<string, number>();

/** Número único por abreviatura dentro del bundle, para los controles que no reciben un identificador. */
export function generarSufijo(prefijo: string): string {
  const siguiente = (contadores.get(prefijo) ?? 0) + 1;
  contadores.set(prefijo, siguiente);
  return String(siguiente);
}

/** `id` final del control: `<prefijo>-<identificador indicado o generado>`. */
export function armarIdentificador(prefijo: string, indicado: string | undefined, generado: string): string {
  return `${prefijo}-${indicado ?? generado}`;
}
