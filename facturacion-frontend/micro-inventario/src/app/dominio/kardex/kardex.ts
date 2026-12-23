import type { TipoMovimiento } from './tipos/tipo-movimiento';
import type { DatosEntrada } from './interfaces/datos-entrada';
import type { DatosAjuste } from './interfaces/datos-ajuste';
import type { DatosTraspaso } from './interfaces/datos-traspaso';
// Movimientos del kárdex (costo promedio ponderado; lo calcula la API). Dominio puro.
export const TIPO_MOVIMIENTO = {
  ENTRADA: 'ENTRADA', SALIDA: 'SALIDA', AJUSTE_POSITIVO: 'AJUSTE_POSITIVO', AJUSTE_NEGATIVO: 'AJUSTE_NEGATIVO',
  TRASPASO_SALIDA: 'TRASPASO_SALIDA', TRASPASO_ENTRADA: 'TRASPASO_ENTRADA',
} as const;
export const TIPOS_MOVIMIENTO = Object.values(TIPO_MOVIMIENTO);
export const ERROR_CANTIDAD = 'La cantidad debe ser mayor que cero.';
export const ERROR_COSTO = 'El costo unitario debe ser mayor que cero.';
export const ERROR_MOTIVO = 'Escribe el motivo del ajuste (conteo físico, merma…).';
export const ERROR_BODEGA_ORIGEN = 'Elige la bodega de origen.';
export const ERROR_BODEGA_DESTINO = 'Elige la bodega de destino.';
export const ERROR_MISMA_BODEGA = 'La bodega de origen y la de destino deben ser distintas.';

const NOMBRES: Record<TipoMovimiento, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE_POSITIVO: 'Ajuste (suma)',
  AJUSTE_NEGATIVO: 'Ajuste (resta)',
  TRASPASO_SALIDA: 'Traspaso (sale)',
  TRASPASO_ENTRADA: 'Traspaso (entra)',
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
export function validarTraspaso(datos: DatosTraspaso): string[] {
  const errores: string[] = [];
  if (datos.bodegaOrigenId === '') {
    errores.push(ERROR_BODEGA_ORIGEN);
  }
  if (datos.bodegaDestinoId === '') {
    errores.push(ERROR_BODEGA_DESTINO);
  }
  if (datos.bodegaOrigenId !== '' && datos.bodegaOrigenId === datos.bodegaDestinoId) {
    errores.push(ERROR_MISMA_BODEGA);
  }
  if (!esPositivo(datos.cantidad)) {
    errores.push(ERROR_CANTIDAD);
  }
  return errores;
}
