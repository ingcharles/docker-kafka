import type { NuevaEmpresa } from './interfaces/nueva-empresa';

export const PATRON_RUC = /^\d{13}$/;
export const ERROR_RUC = 'El RUC debe tener 13 dígitos.';
export const ERROR_RAZON_SOCIAL = 'La razón social es obligatoria.';
export const ERROR_DIRECCION_MATRIZ = 'La dirección de la matriz es obligatoria.';
export const ERROR_AMBIENTE = 'Elige el ambiente del SRI.';

/** Los errores del formulario de alta de una empresa; la API vuelve a validar. */
export function validarNuevaEmpresa(datos: NuevaEmpresa): string[] {
  const errores: string[] = [];
  if (!PATRON_RUC.test(datos.ruc)) {
    errores.push(ERROR_RUC);
  }
  if (datos.razonSocial.trim() === '') {
    errores.push(ERROR_RAZON_SOCIAL);
  }
  if (datos.direccionMatriz.trim() === '') {
    errores.push(ERROR_DIRECCION_MATRIZ);
  }
  if (datos.ambiente === '') {
    errores.push(ERROR_AMBIENTE);
  }
  return errores;
}
