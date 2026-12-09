// Reglas de los formularios de accesos, iguales a las del servidor para avisar antes de enviar (la API valida igual).
import { ROLES_EMPRESA, type AlcanceMiembro, type DatosModulo, type DatosOpcion, type NuevoMiembro } from '../accesos/accesos';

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
  return errores;
}

const PATRON_CODIGO_SEDE = /^\d{3}$/;

export const ERROR_ALCANCE_CODIGO = 'El establecimiento y el punto de emisión son de 3 dígitos, por ejemplo 001.';
export const ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO = 'Para acotar a un punto de emisión elige primero su establecimiento.';

/** Rol y alcance de un usuario (la API reemplaza los dos juntos); un código vacío significa sin restricción. */
export function validarAcceso(rol: string, alcance: AlcanceMiembro): string[] {
  const errores: string[] = [];
  if (!(ROLES_EMPRESA as readonly string[]).includes(rol)) {
    errores.push(ERROR_ROL);
  }
  const { establecimiento, puntoEmision } = alcance;
  if ((establecimiento !== '' && !PATRON_CODIGO_SEDE.test(establecimiento)) || (puntoEmision !== '' && !PATRON_CODIGO_SEDE.test(puntoEmision))) {
    errores.push(ERROR_ALCANCE_CODIGO);
  }
  if (puntoEmision !== '' && establecimiento === '') {
    errores.push(ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO);
  }
  return errores;
}

export function validarPermiso(permiso: string): string[] {
  return permiso.trim() === '' ? [ERROR_PERMISO] : [];
}

const PATRON_CODIGO_MODULO = /^[a-z][a-z0-9-]{1,39}$/;
const PATRON_RUTA = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
const MAXIMO_ETIQUETA = 80;
const MAXIMO_RUTA = 60;
const MAXIMO_ORDEN = 9999;

export const ERROR_CODIGO_MODULO = 'El código va en minúsculas, números y guiones (2 a 40 caracteres).';
export const ERROR_RUTA = 'La ruta va en minúsculas, números y guiones, con / entre niveles (hasta 60 caracteres).';
export const ERROR_ETIQUETA = 'Escribe el texto que verá el usuario (hasta 80 caracteres).';
export const ERROR_ORDEN = 'El orden es un número entre 0 y 9999.';
export const ERROR_PERMISO_DEL_MODULO = 'El permiso debe ser del mismo módulo (por ejemplo, inventario:read).';

function validarEtiquetaYOrden(etiqueta: string, orden: number): string[] {
  const errores: string[] = [];
  if (etiqueta.trim() === '' || etiqueta.length > MAXIMO_ETIQUETA) {
    errores.push(ERROR_ETIQUETA);
  }
  if (!Number.isInteger(orden) || orden < 0 || orden > MAXIMO_ORDEN) {
    errores.push(ERROR_ORDEN);
  }
  return errores;
}

/** Con `soloCambios` (editar) el código no se revisa porque no se cambia. */
export function validarModulo(datos: DatosModulo, soloCambios = false): string[] {
  const errores = soloCambios || PATRON_CODIGO_MODULO.test(datos.codigo) ? [] : [ERROR_CODIGO_MODULO];
  return [...errores, ...validarEtiquetaYOrden(datos.etiqueta, datos.orden)];
}

/** El permiso de una pantalla es de su propio módulo: `<modulo>:<accion>`. */
export function validarOpcion(modulo: string, datos: DatosOpcion, soloCambios = false): string[] {
  const errores: string[] = [];
  if (!soloCambios && (datos.ruta.length > MAXIMO_RUTA || !PATRON_RUTA.test(datos.ruta))) {
    errores.push(ERROR_RUTA);
  }
  if (!datos.permiso.startsWith(`${modulo}:`)) {
    errores.push(ERROR_PERMISO_DEL_MODULO);
  }
  return [...errores, ...validarEtiquetaYOrden(datos.etiqueta, datos.orden)];
}
