// Reglas de los formularios de accesos, iguales a las del servidor para avisar antes de enviar (la API valida igual).
import { ROLES_EMPRESA } from '../accesos/accesos';
import type { AlcanceMiembro } from '../accesos/interfaces/alcance-miembro';
import type { NuevoMiembro } from '../accesos/interfaces/nuevo-miembro';

const PATRON_RUC = /^\d{13}$/;
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ERROR_RUC = 'El RUC debe tener 13 dígitos.';
export const ERROR_CORREO = 'Escribe un correo válido.';
export const ERROR_ROL = 'Elige un rol: ADMIN, OPERADOR o LECTURA.';
export const ERROR_PERMISO = 'Elige el permiso.';

export function validarRuc(ruc: string): string[] {
  return PATRON_RUC.test(ruc.trim()) ? [] : [ERROR_RUC];
}

export function validarNuevoMiembro(datos: NuevoMiembro): string[] {
  const errores: string[] = [];
  if (!PATRON_CORREO.test(datos.email.trim())) {
    errores.push(ERROR_CORREO);
  }
  if (!(ROLES_EMPRESA as readonly string[]).includes(datos.rol)) {
    errores.push(ERROR_ROL);
  }
  return [...errores, ...validarAlcance(datos.alcance)];
}

const PATRON_CODIGO_SEDE = /^\d{3}$/;

export const ERROR_ALCANCE_CODIGO = 'El establecimiento y el punto de emisión son de 3 dígitos, por ejemplo 001.';
export const ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO = 'Para acotar a un punto de emisión elige primero su establecimiento.';

/** El alcance de un usuario: un código vacío significa sin restricción; el punto de emisión exige su establecimiento. */
export function validarAlcance(alcance: AlcanceMiembro): string[] {
  const errores: string[] = [];
  const { establecimiento, puntoEmision } = alcance;
  if ((establecimiento !== '' && !PATRON_CODIGO_SEDE.test(establecimiento)) || (puntoEmision !== '' && !PATRON_CODIGO_SEDE.test(puntoEmision))) {
    errores.push(ERROR_ALCANCE_CODIGO);
  }
  if (puntoEmision !== '' && establecimiento === '') {
    errores.push(ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO);
  }
  return errores;
}

/** Rol y alcance de un usuario (la API reemplaza los dos juntos). */
export function validarAcceso(rol: string, alcance: AlcanceMiembro): string[] {
  const errores: string[] = [];
  if (!(ROLES_EMPRESA as readonly string[]).includes(rol)) {
    errores.push(ERROR_ROL);
  }
  return [...errores, ...validarAlcance(alcance)];
}

export function validarPermiso(permiso: string): string[] {
  return permiso.trim() === '' ? [ERROR_PERMISO] : [];
}
