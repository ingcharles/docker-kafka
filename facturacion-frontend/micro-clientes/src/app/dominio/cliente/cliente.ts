// Cliente (comprador frecuente) de la empresa activa y sus reglas. Dominio puro.
import {
  TIPO_CEDULA, TIPO_IDENTIFICACION_EXTERIOR, TIPO_PASAPORTE, TIPO_RUC, validarIdentificacion,
} from '@facturacion-frontend/comun';

/** Consumidor final no se guarda como cliente: su identificación es fija y se elige al emitir. */
export const TIPOS_IDENTIFICACION_CLIENTE = [TIPO_RUC, TIPO_CEDULA, TIPO_PASAPORTE, TIPO_IDENTIFICACION_EXTERIOR] as const;

const NOMBRES_TIPO: Readonly<Record<string, string>> = {
  [TIPO_RUC]: 'RUC',
  [TIPO_CEDULA]: 'Cédula',
  [TIPO_PASAPORTE]: 'Pasaporte',
  [TIPO_IDENTIFICACION_EXTERIOR]: 'Identificación del exterior',
};

/** Longitudes máximas de la API (CrearClienteRequest). */
export const LONGITUD_MAXIMA_RAZON_SOCIAL = 300;
export const LONGITUD_MAXIMA_CORREO = 300;
export const LONGITUD_MAXIMA_DIRECCION = 300;
export const LONGITUD_MAXIMA_TELEFONO = 30;

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ERROR_RAZON_SOCIAL = 'Escribe la razón social o el nombre del cliente.';
export const ERROR_CORREO = 'El correo no tiene un formato válido.';
export const ERROR_LONGITUD_RAZON_SOCIAL = `La razón social admite hasta ${LONGITUD_MAXIMA_RAZON_SOCIAL} caracteres.`;
export const ERROR_LONGITUD_CORREO = `El correo admite hasta ${LONGITUD_MAXIMA_CORREO} caracteres.`;
export const ERROR_LONGITUD_DIRECCION = `La dirección admite hasta ${LONGITUD_MAXIMA_DIRECCION} caracteres.`;
export const ERROR_LONGITUD_TELEFONO = `El teléfono admite hasta ${LONGITUD_MAXIMA_TELEFONO} caracteres.`;

export interface Cliente {
  readonly id: string;
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string | null;
  readonly direccion: string | null;
  readonly telefono: string | null;
  readonly activo: boolean;
  readonly creadoEn: string;
}

/** Lo que se escribe en el formulario. La identificación no cambia al editar (la API no la recibe). */
export interface DatosCliente {
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string;
  readonly direccion: string;
  readonly telefono: string;
}

export interface FiltrosClientes {
  readonly q?: string;
  readonly tipoIdentificacion?: string;
  readonly activo?: boolean;
}

export function obtenerNombreTipoIdentificacion(tipo: string): string {
  return NOMBRES_TIPO[tipo] ?? tipo;
}

function excede(valor: string, maximo: number): boolean {
  return valor.trim().length > maximo;
}

export function validarCliente(datos: DatosCliente): string[] {
  const errores = [...validarIdentificacion(datos.tipoIdentificacion, datos.identificacion)];
  const razonSocial = datos.razonSocial.trim();
  const correo = datos.correo.trim();
  if (!razonSocial) {
    errores.push(ERROR_RAZON_SOCIAL);
  } else if (excede(razonSocial, LONGITUD_MAXIMA_RAZON_SOCIAL)) {
    errores.push(ERROR_LONGITUD_RAZON_SOCIAL);
  }
  if (excede(correo, LONGITUD_MAXIMA_CORREO)) {
    errores.push(ERROR_LONGITUD_CORREO);
  } else if (correo && !CORREO_VALIDO.test(correo)) {
    errores.push(ERROR_CORREO);
  }
  if (excede(datos.direccion, LONGITUD_MAXIMA_DIRECCION)) {
    errores.push(ERROR_LONGITUD_DIRECCION);
  }
  if (excede(datos.telefono, LONGITUD_MAXIMA_TELEFONO)) {
    errores.push(ERROR_LONGITUD_TELEFONO);
  }
  return errores;
}

/** Datos del formulario a partir de un cliente guardado (para editarlo). */
export function convertirADatos(cliente: Cliente): DatosCliente {
  return {
    tipoIdentificacion: cliente.tipoIdentificacion,
    identificacion: cliente.identificacion,
    razonSocial: cliente.razonSocial,
    correo: cliente.correo ?? '',
    direccion: cliente.direccion ?? '',
    telefono: cliente.telefono ?? '',
  };
}
