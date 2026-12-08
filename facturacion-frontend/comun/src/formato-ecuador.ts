// Formato de fechas y dinero como se usan en Ecuador: hora de Guayaquil (no la del navegador) y dólares con dos
// decimales. Las pantallas no arman su propio Intl.DateTimeFormat ni redondean a mano.
export const IDIOMA_ECUADOR = 'es-EC';
export const ZONA_HORARIA_ECUADOR = 'America/Guayaquil';
export const MONEDA_ECUADOR = 'USD';
export const DECIMALES_DINERO = 2;

const FORMATO_FECHA = new Intl.DateTimeFormat(IDIOMA_ECUADOR, { dateStyle: 'medium', timeZone: ZONA_HORARIA_ECUADOR });
const FORMATO_FECHA_HORA = new Intl.DateTimeFormat(IDIOMA_ECUADOR, {
  dateStyle: 'medium',
  timeStyle: 'short',
  hourCycle: 'h23', // 24 horas, igual en todos los navegadores (es-EC daría "10:00 p. m.")
  timeZone: ZONA_HORARIA_ECUADOR,
});
const FORMATO_DINERO = new Intl.NumberFormat(IDIOMA_ECUADOR, {
  style: 'currency',
  currency: MONEDA_ECUADOR,
  minimumFractionDigits: DECIMALES_DINERO,
  maximumFractionDigits: DECIMALES_DINERO,
});
/** Fecha del calendario en Ecuador como la pide la API (`aaaa-mm-dd`); el idioma sueco la escribe así. */
const FORMATO_FECHA_ISO = new Intl.DateTimeFormat('sv-SE', { timeZone: ZONA_HORARIA_ECUADOR });

/** La fecha leída, o null si no llegó o no es una fecha válida. */
function leerFecha(valor: string | Date | null | undefined): Date | null {
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** `8 dic 2026`, en hora de Ecuador. */
export function formatearFecha(valor: string | Date | null | undefined): string {
  const fecha = leerFecha(valor);
  return fecha ? FORMATO_FECHA.format(fecha) : '';
}

/** `8 dic 2026, 10:30`, en hora de Ecuador. */
export function formatearFechaHora(valor: string | Date | null | undefined): string {
  const fecha = leerFecha(valor);
  return fecha ? FORMATO_FECHA_HORA.format(fecha) : '';
}

/** `$11,50` con dos decimales; vacío si no hay valor. */
export function formatearDinero(valor: number | string | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') {
    return '';
  }
  const numero = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(numero) ? FORMATO_DINERO.format(numero) : '';
}

/** Redondea a centavos (mitad hacia arriba, como el SRI), sin los errores de coma flotante de `toFixed`. */
export function redondearDinero(valor: number): number {
  const factor = 10 ** DECIMALES_DINERO;
  return Math.round((valor + Number.EPSILON) * factor) / factor;
}

/** La fecha de hoy en Ecuador (`aaaa-mm-dd`), aunque el navegador esté en otra zona. */
export function obtenerHoyEcuador(ahora: Date = new Date()): string {
  return FORMATO_FECHA_ISO.format(ahora);
}
