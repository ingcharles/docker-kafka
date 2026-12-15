import type { ValidationErrors } from '@angular/forms';

export const MENSAJE_OBLIGATORIO = 'Este campo es obligatorio.';
export const MENSAJE_CORREO = 'Escribe un correo válido.';
export const MENSAJE_FORMATO = 'El formato no es válido.';
export const MENSAJE_INVALIDO = 'El valor no es válido.';

/** Un validador propio puede informar su texto con `{ clave: { mensaje: '...' } }`; es el que se muestra tal cual. */
interface ErrorConMensaje {
  mensaje: string;
}

function tieneMensaje(error: unknown): error is ErrorConMensaje {
  return typeof error === 'object' && error !== null && typeof (error as ErrorConMensaje).mensaje === 'string';
}

/** Texto, en español, del primer error de un control (`control.errors`); `null` si no tiene errores. */
export function describirErrorCampo(errores: ValidationErrors | null): string | null {
  if (errores === null) {
    return null;
  }
  const propio = Object.values(errores).find(tieneMensaje);
  if (propio) {
    return propio.mensaje;
  }
  if (errores['required']) {
    return MENSAJE_OBLIGATORIO;
  }
  if (errores['email']) {
    return MENSAJE_CORREO;
  }
  const largoMaximo = errores['maxlength'] as { requiredLength: number } | undefined;
  if (largoMaximo) {
    return `Escribe hasta ${largoMaximo.requiredLength} caracteres.`;
  }
  const largoMinimo = errores['minlength'] as { requiredLength: number } | undefined;
  if (largoMinimo) {
    return `Escribe al menos ${largoMinimo.requiredLength} caracteres.`;
  }
  const minimo = errores['min'] as { min: number } | undefined;
  if (minimo) {
    return `El valor mínimo es ${minimo.min}.`;
  }
  const maximo = errores['max'] as { max: number } | undefined;
  if (maximo) {
    return `El valor máximo es ${maximo.max}.`;
  }
  if (errores['pattern']) {
    return MENSAJE_FORMATO;
  }
  return MENSAJE_INVALIDO;
}
