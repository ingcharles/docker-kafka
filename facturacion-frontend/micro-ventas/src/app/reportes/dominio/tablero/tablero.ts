import type { VentaNeta } from './interfaces/venta-neta';
import { AGRUPACION } from '../reporte/reporte';
import type { Agrupacion } from '../reporte/tipos/agrupacion';

/** Con más días que estos, las ventas se muestran por mes para que se puedan leer. */
export const DIAS_MAXIMOS_POR_DIA = 62;
const MILISEGUNDOS_POR_DIA = 86_400_000;
const PORCENTAJE = 100;

export function elegirAgrupacion(desde: string, hasta: string): Agrupacion {
  const dias = (Date.parse(hasta) - Date.parse(desde)) / MILISEGUNDOS_POR_DIA + 1;
  return dias > DIAS_MAXIMOS_POR_DIA ? AGRUPACION.MES : AGRUPACION.DIA;
}

/** La suma se hace en centavos para que no aparezcan decimales de más. */
export function sumarVentaNeta(ventas: readonly VentaNeta[]): number {
  return ventas.reduce((centavos, venta) => centavos + Math.round(venta.ventaNeta * PORCENTAJE), 0) / PORCENTAJE;
}

/** El período de igual duración que termina el día antes de {@code desde}, para comparar. */
export function calcularPeriodoAnterior(desde: string, hasta: string): { desde: string; hasta: string } {
  const inicio = Date.parse(desde);
  const duracion = Date.parse(hasta) - inicio;
  const fin = inicio - MILISEGUNDOS_POR_DIA;
  const fecha = (milisegundos: number): string => new Date(milisegundos).toISOString().slice(0, 10);
  return { desde: fecha(fin - duracion), hasta: fecha(fin) };
}

/** Cambio porcentual con un decimal; sin ventas antes no hay con qué comparar. */
export function calcularVariacion(actual: number, anterior: number): number | null {
  return anterior > 0 ? Math.round(((actual - anterior) / anterior) * PORCENTAJE * 10) / 10 : null;
}
