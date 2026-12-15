import type { DatosPlantilla } from './interfaces/datos-plantilla';
import type { AccionVersion } from './tipos/accion-version';
// Plantilla del correo que recibe el comprador, propia de la empresa y por tipo de comprobante. Reglas puras, sin Angular.

/** Plantilla que cubre a cualquier tipo que no tenga la suya; no es un tipo del catálogo de comprobantes. */
export const TIPO_PLANTILLA_GENERICO = 'GENERICO';

export const NOMBRE_TIPO_GENERICO = 'Genérica (tipos sin plantilla propia)';

/** Límites de la API (PlantillaCorreoEmpresa en notificacion-service). */
export const ASUNTO_MAXIMO = 200;
export const HTML_MAXIMO = 100_000;
export const TEXTO_MAXIMO = 50_000;

export const ERROR_ASUNTO_OBLIGATORIO = 'Escribe el asunto del correo.';
export const ERROR_ASUNTO_LARGO = `El asunto admite hasta ${ASUNTO_MAXIMO} caracteres.`;
export const ERROR_HTML_OBLIGATORIO = 'Escribe el cuerpo HTML del correo.';
export const ERROR_HTML_LARGO = `El cuerpo HTML admite hasta ${HTML_MAXIMO} caracteres.`;
export const ERROR_TEXTO_LARGO = `El cuerpo en texto admite hasta ${TEXTO_MAXIMO} caracteres.`;

export function obtenerTextoAccion(accion: AccionVersion): string {
  return accion === 'ELIMINADA' ? 'Eliminada' : 'Reemplazada';
}

/** Deja los textos sin espacios sobrantes en los extremos; el cuerpo en texto vacío viaja como vacío. */
export function normalizarPlantilla(datos: DatosPlantilla): DatosPlantilla {
  return { asunto: datos.asunto.trim(), cuerpoHtml: datos.cuerpoHtml.trim(), cuerpoTexto: datos.cuerpoTexto.trim(), activa: datos.activa };
}

/** Errores que se pueden ver sin ir a la API (la API valida además las variables y limpia el HTML). */
export function validarPlantilla(datos: DatosPlantilla): string[] {
  const errores: string[] = [];
  if (datos.asunto.trim() === '') {
    errores.push(ERROR_ASUNTO_OBLIGATORIO);
  } else if (datos.asunto.trim().length > ASUNTO_MAXIMO) {
    errores.push(ERROR_ASUNTO_LARGO);
  }
  if (datos.cuerpoHtml.trim() === '') {
    errores.push(ERROR_HTML_OBLIGATORIO);
  } else if (datos.cuerpoHtml.trim().length > HTML_MAXIMO) {
    errores.push(ERROR_HTML_LARGO);
  }
  if (datos.cuerpoTexto.trim().length > TEXTO_MAXIMO) {
    errores.push(ERROR_TEXTO_LARGO);
  }
  return errores;
}
