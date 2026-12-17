import { TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import type { BorradorFactura } from '../factura/interfaces/borrador-factura';
import { validarFactura } from '../factura/factura';

export const ERROR_PROVEEDOR_CONSUMIDOR_FINAL = 'La liquidación de compra necesita al proveedor identificado: no se emite a consumidor final.';

/**
 * La liquidación de compra tiene la forma de una factura (detalle, impuestos, pagos); la contraparte es el proveedor, que debe
 * estar identificado. Quien llama pasa el proveedor en el campo `comprador` del borrador.
 */
export function validarLiquidacionCompra(borrador: BorradorFactura): string[] {
  const errores = borrador.comprador.tipoIdentificacion === TIPO_CONSUMIDOR_FINAL ? [ERROR_PROVEEDOR_CONSUMIDOR_FINAL] : [];
  return [...errores, ...validarFactura(borrador)];
}
