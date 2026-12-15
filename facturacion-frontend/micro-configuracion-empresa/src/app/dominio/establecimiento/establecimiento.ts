// Establecimientos de la empresa y sus puntos de emisión. Dominio puro.
export const TIPOS_ESTABLECIMIENTO = ['MATRIZ', 'SUCURSAL'] as const;
export type TipoEstablecimiento = (typeof TIPOS_ESTABLECIMIENTO)[number];

export interface Establecimiento {
  readonly id: string;
  readonly codigo: string;
  readonly direccion: string;
  readonly tipo: TipoEstablecimiento;
  readonly activo: boolean;
}

export interface PuntoEmision {
  readonly id: string;
  readonly codigo: string;
  readonly descripcion: string | null;
  readonly activo: boolean;
}

export interface DatosEstablecimiento {
  readonly codigo: string;
  readonly direccion: string;
  readonly tipo: TipoEstablecimiento;
  readonly activo: boolean;
}

export interface DatosPuntoEmision {
  readonly codigo: string;
  readonly descripcion: string;
  readonly activo: boolean;
}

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
