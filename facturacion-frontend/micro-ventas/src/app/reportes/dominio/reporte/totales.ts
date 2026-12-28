import { formatearCelda } from './formato-celda';
import type { ColumnaReporte } from './interfaces/columna-reporte';
import type { FormatoColumna } from './tipos/formato-columna';

const FORMATOS_QUE_SUMAN: readonly FormatoColumna[] = ['dinero', 'entero', 'cantidad'];
/** Cantidades con hasta seis decimales: se suma en enteros para no arrastrar errores de coma flotante. */
const ESCALA = 1_000_000;

export function sumaColumna(columna: ColumnaReporte): boolean {
  return !columna.sinTotal && FORMATOS_QUE_SUMAN.includes(columna.formato);
}

export function sumarColumna(filas: readonly Readonly<Record<string, unknown>>[], columna: ColumnaReporte): string {
  const suma = filas.reduce((total, fila) => total + Math.round((Number(fila[columna.campo]) || 0) * ESCALA), 0) / ESCALA;
  return formatearCelda(suma, columna.formato);
}
