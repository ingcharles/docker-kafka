import { formatearDinero, formatearFechaHora } from '@facturacion-frontend/comun';
import type { FormatoColumna } from './tipos/formato-columna';

export const SIN_DATO = '—';
const SIMBOLO_PORCENTAJE = ' %';

function esNumeroOTexto(valor: unknown): valor is number | string {
  return typeof valor === 'number' || typeof valor === 'string';
}

/** El texto con que se muestra y exporta una celda según su formato; lo que no viene se muestra como «—». */
export function formatearCelda(valor: unknown, formato: FormatoColumna): string {
  if (valor === null || valor === undefined || valor === '' || !esNumeroOTexto(valor)) {
    return SIN_DATO;
  }
  switch (formato) {
    case 'dinero':
      return formatearDinero(valor);
    case 'porcentaje':
      return `${valor}${SIMBOLO_PORCENTAJE}`;
    case 'fechaHora':
      return formatearFechaHora(String(valor));
    default:
      return String(valor);
  }
}
