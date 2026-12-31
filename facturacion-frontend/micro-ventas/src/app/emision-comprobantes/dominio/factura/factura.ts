import { calcularTotales, superaElValorDeLaLinea } from '../calculo/calculo';
import type { TotalesComprobante } from '../calculo/interfaces/totales-comprobante';
import { validarIdentificacion } from '../identificacion/identificacion';
import type { Comprador } from './interfaces/comprador';
import type { CampoAdicional } from './interfaces/campo-adicional';
import { aCalculable, tieneIva } from '../linea/linea';
import type { LineaComprobante } from '../linea/interfaces/linea-comprobante';
import type { PagoComprobante } from './interfaces/pago-comprobante';
import type { BorradorFactura } from './interfaces/borrador-factura';

/** Forma de pago con la que empieza la factura si el catálogo no marca ninguna: la que usa el servidor si no se manda (Tabla 24). */
export const FORMA_PAGO_POR_DEFECTO = '01';

export const ERROR_RAZON_SOCIAL = 'Escribe la razón social o el nombre del comprador.';
export const ERROR_SIN_LINEAS = 'Agrega al menos una línea a la factura.';
export const ERROR_SIN_PAGOS = 'Agrega al menos una forma de pago.';

const PLAZO_NUMERICO = /^\d{1,12}(\.\d{1,2})?$/;
const CENTAVOS = 100;

function errorDeLinea(numero: number, mensaje: string): string {
  return `Línea ${numero}: ${mensaje}`;
}

function errorDePago(numero: number, mensaje: string): string {
  return `Pago ${numero}: ${mensaje}`;
}

export function armarErrorPagosNoCuadran(suma: number, total: number): string {
  return `Los pagos suman ${suma.toFixed(2)} y el total de la factura es ${total.toFixed(2)}.`;
}

function aCentavos(valor: number): number {
  return Math.round(valor * CENTAVOS);
}

function validarLinea(linea: LineaComprobante, numero: number): string[] {
  const errores: string[] = [];
  if (!linea.codigoPrincipal.trim()) errores.push(errorDeLinea(numero, 'falta el código.'));
  if (!linea.descripcion.trim()) errores.push(errorDeLinea(numero, 'falta la descripción.'));
  if (linea.cantidad === null || linea.cantidad <= 0) errores.push(errorDeLinea(numero, 'la cantidad debe ser mayor que cero.'));
  if (linea.precioUnitario === null || linea.precioUnitario <= 0) errores.push(errorDeLinea(numero, 'el precio debe ser mayor que cero.'));
  if (linea.descuento !== null && linea.descuento < 0) errores.push(errorDeLinea(numero, 'el descuento no puede ser negativo.'));
  if (superaElValorDeLaLinea(aCalculable(linea))) errores.push(errorDeLinea(numero, 'el descuento supera el valor de la línea.'));
  if (!tieneIva(linea)) errores.push(errorDeLinea(numero, 'elige una tarifa de IVA vigente.'));
  return errores;
}

function validarPago(pago: PagoComprobante, numero: number): string[] {
  const errores: string[] = [];
  if (!pago.formaPago) errores.push(errorDePago(numero, 'elige la forma de pago.'));
  if (pago.total === null || pago.total <= 0) errores.push(errorDePago(numero, 'el valor debe ser mayor que cero.'));
  const hayPlazo = pago.plazo.trim() !== '';
  const hayUnidad = pago.unidadTiempo.trim() !== '';
  if (hayPlazo !== hayUnidad) errores.push(errorDePago(numero, 'el plazo y su unidad (días, meses) van juntos.'));
  if (hayPlazo && !PLAZO_NUMERICO.test(pago.plazo.trim())) errores.push(errorDePago(numero, 'el plazo debe ser un número.'));
  return errores;
}

/** La suma de los pagos debe ser el importe total, al centavo (la misma regla que valida el servidor). */
function validarPagos(pagos: readonly PagoComprobante[], totales: TotalesComprobante): string[] {
  if (pagos.length === 0) {
    return [ERROR_SIN_PAGOS];
  }
  const errores = pagos.flatMap((pago, indice) => validarPago(pago, indice + 1));
  const suma = pagos.reduce((acumulado, pago) => acumulado + aCentavos(pago.total ?? 0), 0);
  if (errores.length === 0 && suma !== aCentavos(totales.importeTotal)) {
    errores.push(armarErrorPagosNoCuadran(suma / CENTAVOS, totales.importeTotal));
  }
  return errores;
}

export function calcularTotalesFactura(lineas: readonly LineaComprobante[]): TotalesComprobante {
  return calcularTotales(lineas.map(aCalculable));
}

/** Tipo y número de identificación, y nombre del comprador. */
export function validarComprador(comprador: Comprador): string[] {
  const errores = [...validarIdentificacion(comprador.tipoIdentificacion, comprador.identificacion)];
  if (!comprador.razonSocial.trim()) errores.push(ERROR_RAZON_SOCIAL);
  return errores;
}

/** Cada línea del detalle (código, descripción, cantidad, precio, descuento e IVA); quien llama revisa que haya líneas. */
export function validarDetalle(lineas: readonly LineaComprobante[]): string[] {
  return lineas.flatMap((linea, indice) => validarLinea(linea, indice + 1));
}

export function validarAdicionales(adicionales: readonly CampoAdicional[]): string[] {
  return adicionales.flatMap((campo, indice) =>
    !campo.nombre.trim() || !campo.valor.trim() ? [`Información adicional ${indice + 1}: escribe el nombre y el valor.`] : [],
  );
}

export function validarFactura(borrador: BorradorFactura): string[] {
  const errores = validarComprador(borrador.comprador);
  if (borrador.lineas.length === 0) {
    return [...errores, ERROR_SIN_LINEAS];
  }
  errores.push(...validarDetalle(borrador.lineas));
  errores.push(...validarPagos(borrador.pagos, calcularTotalesFactura(borrador.lineas)));
  errores.push(...validarAdicionales(borrador.adicionales));
  return errores;
}
