// Reglas de los formularios de la cuenta, iguales a las del servidor para avisar antes de enviar (la API valida igual).
import { LONGITUD_MAXIMA_CONTRASENA, LONGITUD_MINIMA_CONTRASENA } from '@facturacion-frontend/comun';
import type { CambioContrasena } from '../cuenta/interfaces/cambio-contrasena';
import type { NuevaApiKey } from '../cuenta/interfaces/nueva-api-key';
import type { PerfilEditable } from '../cuenta/interfaces/perfil-editable';

export const EXPIRACION_POR_DEFECTO_DIAS = 365;
export const EXPIRACION_MAXIMA_DIAS = 3650;

export const PATRON_RUC = /^\d{13}$/;
export const PATRON_CODIGO = /^\d{3}$/;

export const ERROR_NOMBRE = 'El nombre es obligatorio.';
export const ERROR_RUC = 'El RUC debe tener 13 dígitos.';
export const ERROR_EXPIRACION = `La expiración debe estar entre 0 (sin expiración) y ${EXPIRACION_MAXIMA_DIAS} días.`;
export const ERROR_ESTABLECIMIENTO = 'El establecimiento debe tener 3 dígitos.';
export const ERROR_PUNTO_EMISION = 'El punto de emisión debe tener 3 dígitos y requiere establecimiento.';
export const ERROR_NOMBRES = 'Los nombres son obligatorios.';
export const ERROR_APELLIDOS = 'Los apellidos son obligatorios.';
export const ERROR_CONTRASENA_ACTUAL = 'Escribe tu contraseña actual.';
export const ERROR_CONTRASENA_LONGITUD = `La contraseña nueva debe tener entre ${LONGITUD_MINIMA_CONTRASENA} y ${LONGITUD_MAXIMA_CONTRASENA} caracteres.`;
export const ERROR_CONTRASENA_IGUAL = 'La contraseña nueva debe ser distinta de la actual.';
export const ERROR_CONTRASENA_CONFIRMACION = 'La confirmación no coincide con la contraseña nueva.';

const estaVacio = (texto?: string): boolean => !texto || texto.trim() === '';

export function validarNuevaApiKey(datos: NuevaApiKey): string[] {
  const errores: string[] = [];
  if (estaVacio(datos.nombre)) {
    errores.push(ERROR_NOMBRE);
  }
  if (!PATRON_RUC.test(datos.ruc)) {
    errores.push(ERROR_RUC);
  }
  if (!Number.isInteger(datos.expiracionEnDias) || datos.expiracionEnDias < 0 || datos.expiracionEnDias > EXPIRACION_MAXIMA_DIAS) {
    errores.push(ERROR_EXPIRACION);
  }
  if (!estaVacio(datos.establecimiento) && !PATRON_CODIGO.test(datos.establecimiento ?? '')) {
    errores.push(ERROR_ESTABLECIMIENTO);
  }
  if (!estaVacio(datos.puntoEmision) && (estaVacio(datos.establecimiento) || !PATRON_CODIGO.test(datos.puntoEmision ?? ''))) {
    errores.push(ERROR_PUNTO_EMISION);
  }
  return errores;
}

export function validarPerfil(datos: PerfilEditable): string[] {
  const errores: string[] = [];
  if (estaVacio(datos.nombres)) {
    errores.push(ERROR_NOMBRES);
  }
  if (estaVacio(datos.apellidos)) {
    errores.push(ERROR_APELLIDOS);
  }
  return errores;
}

export function validarCambioContrasena(datos: CambioContrasena, confirmacion: string): string[] {
  const errores: string[] = [];
  if (estaVacio(datos.passwordActual)) {
    errores.push(ERROR_CONTRASENA_ACTUAL);
  }
  if (datos.passwordNueva.length < LONGITUD_MINIMA_CONTRASENA || datos.passwordNueva.length > LONGITUD_MAXIMA_CONTRASENA) {
    errores.push(ERROR_CONTRASENA_LONGITUD);
  } else if (datos.passwordNueva === datos.passwordActual) {
    errores.push(ERROR_CONTRASENA_IGUAL);
  }
  if (datos.passwordNueva !== confirmacion) {
    errores.push(ERROR_CONTRASENA_CONFIRMACION);
  }
  return errores;
}
