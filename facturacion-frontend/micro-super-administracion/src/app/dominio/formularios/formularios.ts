// Reglas de los formularios del menú, iguales a las del servidor para avisar antes de enviar (la API valida igual).
import type { DatosModulo } from '../plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../plataforma/interfaces/datos-opcion';

const PATRON_CODIGO_MODULO = /^[a-z][a-z0-9-]{1,39}$/;
const PATRON_CODIGO_OPCION = /^[a-z][a-z0-9.-]{1,79}$/;
const PATRON_RUTA = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
const MAXIMO_ETIQUETA = 80;
const MAXIMO_RUTA = 60;
const MAXIMO_ORDEN = 9999;

export const ERROR_CODIGO_MODULO = 'El código va en minúsculas, números y guiones (2 a 40 caracteres).';
export const ERROR_CODIGO_OPCION = 'El código va en minúsculas, números, puntos y guiones (2 a 80 caracteres).';
export const ERROR_FORMA_OPCION = 'Una pantalla lleva módulo, ruta y permiso; una carpeta no lleva ninguno de los tres.';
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

/** Un nodo es una pantalla (módulo, ruta y permiso) o una carpeta (ninguno de los tres); el permiso es del módulo de la pantalla. */
export function validarOpcion(datos: DatosOpcion, soloCambios = false): string[] {
  const errores: string[] = [];
  if (!soloCambios && !PATRON_CODIGO_OPCION.test(datos.codigo)) {
    errores.push(ERROR_CODIGO_OPCION);
  }
  const campos = [datos.modulo, datos.ruta, datos.permiso].filter((campo) => campo !== '');
  if (campos.length !== 0 && campos.length !== 3) {
    errores.push(ERROR_FORMA_OPCION);
  } else if (campos.length === 3) {
    if (datos.ruta.length > MAXIMO_RUTA || !PATRON_RUTA.test(datos.ruta)) {
      errores.push(ERROR_RUTA);
    }
    if (!datos.permiso.startsWith(`${datos.modulo}:`)) {
      errores.push(ERROR_PERMISO_DEL_MODULO);
    }
  }
  return [...errores, ...validarEtiquetaYOrden(datos.etiqueta, datos.orden)];
}
