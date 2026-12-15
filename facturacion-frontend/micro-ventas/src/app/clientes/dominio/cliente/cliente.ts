// Cliente (comprador frecuente) de la empresa activa y sus reglas. Dominio puro.
import { validarIdentificacion } from '@facturacion-frontend/comun';
import type { Cliente } from './interfaces/cliente';
import type { DatosCliente } from './interfaces/datos-cliente';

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
