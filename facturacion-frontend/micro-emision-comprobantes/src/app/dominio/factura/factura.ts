import { calcularTotales, superaElValorDeLaLinea, type TotalesComprobante } from '../calculo/calculo';
import { validarIdentificacion } from '../identificacion/identificacion';
import { aCalculable, tieneIva, type LineaComprobante } from '../linea/linea';

/** Forma de pago con la que empieza la factura: la que usa el servidor si no se manda ninguna (Tabla 24). */
export const FORMA_PAGO_POR_DEFECTO = '01';

export interface Comprador {
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly direccion: string;
  /** Uno o varios correos separados por coma; vacío = no se envía el comprobante por correo. */
  readonly correo: string;
}

export interface PagoComprobante {
  /** Identifica la forma de pago en la pantalla. */
  readonly clave: number;
  readonly formaPago: string;
  readonly total: number | null;
  /** Solo para pagos a plazo: van juntos o ninguno. */
  readonly plazo: string;
  readonly unidadTiempo: string;
}

/** Información adicional del comprobante (campoAdicional del XML y del RIDE). */
export interface CampoAdicional {
  /** Identifica el dato en la pantalla. */
  readonly clave: number;
  readonly nombre: string;
  readonly valor: string;
}

export interface BorradorFactura {
  readonly comprador: Comprador;
  readonly lineas: readonly LineaComprobante[];
  readonly pagos: readonly PagoComprobante[];
  readonly adicionales: readonly CampoAdicional[];
}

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

export function validarFactura(borrador: BorradorFactura): string[] {
  const { comprador } = borrador;
  const errores = [...validarIdentificacion(comprador.tipoIdentificacion, comprador.identificacion)];
  if (!comprador.razonSocial.trim()) errores.push(ERROR_RAZON_SOCIAL);
  if (borrador.lineas.length === 0) {
    return [...errores, ERROR_SIN_LINEAS];
  }
  errores.push(...borrador.lineas.flatMap((linea, indice) => validarLinea(linea, indice + 1)));
  errores.push(...validarPagos(borrador.pagos, calcularTotalesFactura(borrador.lineas)));
  borrador.adicionales.forEach((campo, indice) => {
    if (!campo.nombre.trim() || !campo.valor.trim()) {
      errores.push(`Información adicional ${indice + 1}: escribe el nombre y el valor.`);
    }
  });
  return errores;
}
