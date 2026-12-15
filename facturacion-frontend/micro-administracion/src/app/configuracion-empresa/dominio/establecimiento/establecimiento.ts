import type { DatosEstablecimiento } from './interfaces/datos-establecimiento';
import type { DatosPuntoEmision } from './interfaces/datos-punto-emision';
// Establecimientos de la empresa y sus puntos de emisión. Dominio puro.
export const TIPOS_ESTABLECIMIENTO = ['MATRIZ', 'SUCURSAL'] as const;
export const ERROR_CODIGO = 'El código es de 3 dígitos, por ejemplo 001.';
export const ERROR_DIRECCION = 'La dirección es obligatoria.';
export const ERROR_TIPO = 'El tipo es matriz o sucursal.';

export const TRES_DIGITOS = /^\d{3}$/;

export function validarEstablecimiento(datos: DatosEstablecimiento): string[] {
  const errores: string[] = [];
  if (!TRES_DIGITOS.test(datos.codigo)) {
    errores.push(ERROR_CODIGO);
  }
  if (datos.direccion.trim() === '') {
    errores.push(ERROR_DIRECCION);
  }
  if (!TIPOS_ESTABLECIMIENTO.includes(datos.tipo)) {
    errores.push(ERROR_TIPO);
  }
  return errores;
}

export function validarPuntoEmision(datos: DatosPuntoEmision): string[] {
  return TRES_DIGITOS.test(datos.codigo) ? [] : [ERROR_CODIGO];
}
