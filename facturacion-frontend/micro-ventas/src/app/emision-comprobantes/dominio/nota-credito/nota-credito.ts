import { calcularTotalesFactura, validarAdicionales, validarComprador, validarDetalle } from '../factura/factura';
import type { TotalesComprobante } from '../calculo/interfaces/totales-comprobante';
import type { LineaComprobante } from '../linea/interfaces/linea-comprobante';
import type { BorradorNotaCredito } from './interfaces/borrador-nota-credito';
import type { DocumentoModificado } from './interfaces/documento-modificado';

/** Tipo del documento que se corrige (Tabla 4 del SRI): la nota se emite sobre facturas (`01`). */
export const TIPO_DOCUMENTO_MODIFICADO = '01';

export const ERROR_SIN_LINEAS_NOTA = 'Agrega al menos una línea a la nota de crédito.';
export const ERROR_NUMERO_DOCUMENTO = 'El número de la factura es de la forma 001-001-000000123.';
export const ERROR_FECHA_DOCUMENTO = 'Elige la fecha de emisión de la factura.';
export const ERROR_FECHA_FUTURA = 'La fecha de la factura no puede ser posterior a hoy.';
export const ERROR_MOTIVO = 'Escribe el motivo de la nota de crédito.';

export const DOCUMENTO_VACIO: DocumentoModificado = { numero: '', fecha: '', motivo: '' };

export const PATRON_NUMERO_DOCUMENTO = /^\d{3}-\d{3}-\d{9}$/;
const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2026-12-08` → `08/12/2026`, el formato de fecha que recibe la API; vacío si no es una fecha válida. */
export function formatearFechaDocumento(fecha: string): string {
  const partes = FECHA_ISO.exec(fecha.trim());
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}

/** El número y la fecha de la factura que corrige o recarga una nota (crédito o débito); la fecha no puede ser posterior a `hoy`. */
export function validarDocumento(documento: DocumentoModificado, hoy: string): string[] {
  const errores: string[] = [];
  if (!PATRON_NUMERO_DOCUMENTO.test(documento.numero.trim())) errores.push(ERROR_NUMERO_DOCUMENTO);
  if (!FECHA_ISO.test(documento.fecha.trim())) {
    errores.push(ERROR_FECHA_DOCUMENTO);
  } else if (documento.fecha.trim() > hoy) {
    errores.push(ERROR_FECHA_FUTURA);
  }
  return errores;
}

/** Los totales se calculan igual que en la factura (la nota lleva el mismo detalle e impuestos). */
export function calcularTotalesNota(lineas: readonly LineaComprobante[]): TotalesComprobante {
  return calcularTotalesFactura(lineas);
}

/** `hoy` es `aaaa-mm-dd` en hora de Ecuador: la fecha del documento que se corrige no puede ser futura. */
export function validarNotaCredito(borrador: BorradorNotaCredito, hoy: string): string[] {
  const errores = [...validarComprador(borrador.comprador), ...validarDocumento(borrador.documento, hoy)];
  if (!borrador.documento.motivo.trim()) errores.push(ERROR_MOTIVO);
  if (borrador.lineas.length === 0) {
    return [...errores, ERROR_SIN_LINEAS_NOTA];
  }
  return [...errores, ...validarDetalle(borrador.lineas), ...validarAdicionales(borrador.adicionales)];
}
