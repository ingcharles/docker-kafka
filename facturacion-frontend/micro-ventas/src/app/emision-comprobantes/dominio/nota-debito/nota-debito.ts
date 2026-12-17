import { redondearDinero } from '@facturacion-frontend/comun';
import type { TotalesComprobante } from '../calculo/interfaces/totales-comprobante';
import { validarAdicionales, validarComprador } from '../factura/factura';
import { validarDocumento } from '../nota-credito/nota-credito';
import type { BorradorNotaDebito } from './interfaces/borrador-nota-debito';
import type { MotivoDebito } from './interfaces/motivo-debito';

export const ERROR_SIN_MOTIVOS = 'Agrega al menos un motivo de cobro a la nota de débito.';
export const ERROR_SIN_IVA = 'Elige la tarifa de IVA de la nota de débito.';

const PORCENTAJE = 100;

function errorDeMotivo(numero: number, mensaje: string): string {
  return `Motivo ${numero}: ${mensaje}`;
}

/** El IVA se calcula sobre la suma de los motivos (como el servidor: un solo bloque de impuestos en el encabezado). */
export function calcularTotalesNotaDebito(motivos: readonly MotivoDebito[], tarifa: number | null): TotalesComprobante {
  const subtotal = redondearDinero(motivos.reduce((suma, motivo) => suma + (motivo.valor ?? 0), 0));
  const iva = redondearDinero((subtotal * (tarifa ?? 0)) / PORCENTAJE);
  return { subtotalSinImpuestos: subtotal, totalDescuento: 0, totalIce: 0, totalIva: iva, totalIrbpnr: 0, importeTotal: redondearDinero(subtotal + iva) };
}

function validarMotivo(motivo: MotivoDebito, numero: number): string[] {
  const errores: string[] = [];
  if (!motivo.razon.trim()) errores.push(errorDeMotivo(numero, 'escribe la razón del cobro.'));
  if (motivo.valor === null || motivo.valor <= 0) errores.push(errorDeMotivo(numero, 'el valor debe ser mayor que cero.'));
  return errores;
}

/** `hoy` es `aaaa-mm-dd` en hora de Ecuador: la fecha de la factura que se recarga no puede ser futura. */
export function validarNotaDebito(borrador: BorradorNotaDebito, hoy: string): string[] {
  const errores = [...validarComprador(borrador.comprador), ...validarDocumento(borrador.documento, hoy)];
  if (borrador.motivos.length === 0) {
    errores.push(ERROR_SIN_MOTIVOS);
  }
  errores.push(...borrador.motivos.flatMap((motivo, indice) => validarMotivo(motivo, indice + 1)));
  if (!borrador.impuesto) errores.push(ERROR_SIN_IVA);
  return [...errores, ...validarAdicionales(borrador.adicionales)];
}
