import type { TipoMovimiento } from './tipos/tipo-movimiento';
import type { DatosEntrada } from './interfaces/datos-entrada';
import type { DatosAjuste } from './interfaces/datos-ajuste';
// Movimientos del kárdex (costo promedio ponderado; lo calcula la API). Dominio puro.
export const TIPOS_MOVIMIENTO = ['ENTRADA', 'SALIDA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'] as const;
export const ERROR_CANTIDAD = 'La cantidad debe ser mayor que cero.';
export const ERROR_COSTO = 'El costo unitario debe ser mayor que cero.';
export const ERROR_MOTIVO = 'Escribe el motivo del ajuste (conteo físico, merma…).';

const NOMBRES: Record<TipoMovimiento, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE_POSITIVO: 'Ajuste (suma)',
  AJUSTE_NEGATIVO: 'Ajuste (resta)',
};

export function obtenerNombreMovimiento(tipo: TipoMovimiento): string {
  return NOMBRES[tipo];
}

function esPositivo(valor: number | null): boolean {
  return valor !== null && valor > 0;
}

export function validarEntrada(datos: DatosEntrada): string[] {
  const errores: string[] = [];
  if (!esPositivo(datos.cantidad)) {
    errores.push(ERROR_CANTIDAD);
  }
  if (!esPositivo(datos.costoUnitario)) {
    errores.push(ERROR_COSTO);
  }
  return errores;
}

export function validarAjuste(datos: DatosAjuste): string[] {
  const errores: string[] = [];
  if (!esPositivo(datos.cantidad)) {
    errores.push(ERROR_CANTIDAD);
  }
  if (datos.motivo.trim() === '') {
    errores.push(ERROR_MOTIVO);
  }
  return errores;
}
