// Certificado de firma (.p12) y logo de la empresa. Dominio puro: valida lo que se sube antes de enviarlo.
export interface Certificado {
  readonly id: string;
  readonly alias: string;
  readonly huellaDigital: string;
  readonly fechaEmisionCertificado: string;
  readonly fechaExpiracionCertificado: string;
  readonly estado: string;
}

/** Archivo elegido por el usuario, reducido a lo que el dominio necesita saber. */
export interface ArchivoElegido {
  readonly nombre: string;
  readonly tamano: number;
  readonly tipo: string;
}

export const TAMANO_MAXIMO_CERTIFICADO = 1024 * 1024;
export const TAMANO_MAXIMO_LOGO = 512 * 1024;
export const TIPOS_LOGO: readonly string[] = ['image/png', 'image/jpeg'];
export const DIAS_AVISO_VENCIMIENTO = 30;

export const ERROR_SIN_ARCHIVO = 'Elige un archivo.';
export const ERROR_EXTENSION_CERTIFICADO = 'El certificado debe ser un archivo .p12 o .pfx.';
export const ERROR_TAMANO_CERTIFICADO = 'El certificado pesa demasiado (máximo 1 MB).';
export const ERROR_SIN_CLAVE = 'Escribe la contraseña del certificado.';
export const ERROR_TIPO_LOGO = 'El logo debe ser una imagen PNG o JPEG.';
export const ERROR_TAMANO_LOGO = 'El logo pesa demasiado (máximo 512 KB).';

const EXTENSION_CERTIFICADO = /\.(p12|pfx)$/i;
const MS_POR_DIA = 86_400_000;

export function validarCertificado(archivo: ArchivoElegido | null, contrasena: string): string[] {
  if (!archivo) {
    return [ERROR_SIN_ARCHIVO];
  }
  const errores: string[] = [];
  if (!EXTENSION_CERTIFICADO.test(archivo.nombre)) {
    errores.push(ERROR_EXTENSION_CERTIFICADO);
  }
  if (archivo.tamano > TAMANO_MAXIMO_CERTIFICADO) {
    errores.push(ERROR_TAMANO_CERTIFICADO);
  }
  if (contrasena === '') {
    errores.push(ERROR_SIN_CLAVE);
  }
  return errores;
}

export function validarLogo(archivo: ArchivoElegido | null): string[] {
  if (!archivo) {
    return [ERROR_SIN_ARCHIVO];
  }
  const errores: string[] = [];
  if (!TIPOS_LOGO.includes(archivo.tipo)) {
    errores.push(ERROR_TIPO_LOGO);
  }
  if (archivo.tamano > TAMANO_MAXIMO_LOGO) {
    errores.push(ERROR_TAMANO_LOGO);
  }
  return errores;
}

/** Días que faltan para que venza (negativo si ya venció). */
export function diasParaVencer(vence: string, ahora: Date): number {
  return Math.floor((new Date(vence).getTime() - ahora.getTime()) / MS_POR_DIA);
}

export function estaPorVencer(vence: string, ahora: Date): boolean {
  return diasParaVencer(vence, ahora) <= DIAS_AVISO_VENCIMIENTO;
}
