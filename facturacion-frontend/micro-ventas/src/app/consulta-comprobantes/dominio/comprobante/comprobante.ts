import type { EstadoComprobante } from './tipos/estado-comprobante';
import type { ResumenComprobante } from './interfaces/resumen-comprobante';
import type { EtapaXml } from './tipos/etapa-xml';
import type { CondicionAnulacion } from './interfaces/condicion-anulacion';
import type { DatosAnulacion } from './interfaces/datos-anulacion';
import type { LineaComprobante } from './interfaces/linea-comprobante';
// Comprobante emitido tal como lo devuelve comprobantes-service, y qué se puede hacer con él según su estado.

export const ESTADO_COMPROBANTE = {
  BORRADOR: 'BORRADOR', FIRMADO: 'FIRMADO', FIRMA_FALLIDA: 'FIRMA_FALLIDA', AUTORIZADO: 'AUTORIZADO', NO_AUTORIZADO: 'NO_AUTORIZADO',
  NOTIFICADO: 'NOTIFICADO', ANULADO: 'ANULADO', STOCK_INSUFICIENTE: 'STOCK_INSUFICIENTE',
} as const;
export const ESTADOS_COMPROBANTE = Object.values(ESTADO_COMPROBANTE);
/** Autorizado por el SRI (con o sin correo enviado): tiene XML autorizado y RIDE, y se puede anular o reenviar. */
const ESTADOS_AUTORIZADOS: readonly EstadoComprobante[] = [ESTADO_COMPROBANTE.AUTORIZADO, ESTADO_COMPROBANTE.NOTIFICADO];
/** Con validez tributaria en algún momento: hay RIDE que descargar. */
const ESTADOS_CON_RIDE: readonly EstadoComprobante[] = [...ESTADOS_AUTORIZADOS, ESTADO_COMPROBANTE.ANULADO];
/** El proceso se detuvo antes del SRI: el orquestador puede volver a mandar el último paso. */
const ESTADOS_REINTENTABLES: readonly EstadoComprobante[] = [ESTADO_COMPROBANTE.BORRADOR, ESTADO_COMPROBANTE.FIRMADO, ESTADO_COMPROBANTE.FIRMA_FALLIDA];

/** Código del impuesto IVA en el detalle (Tabla 16 del SRI); los demás (ICE, IRBPNR) no son IVA. */
const CODIGO_IMPUESTO_IVA = '2';
const CENTAVOS = 100;

function redondear(valor: number): number {
  return Math.round(valor * CENTAVOS) / CENTAVOS;
}

/** El IVA de una línea: la suma de sus impuestos con código de IVA. */
export function calcularIvaLinea(linea: Pick<LineaComprobante, 'impuestos'>): number {
  return redondear(linea.impuestos.filter((impuesto) => CODIGO_IMPUESTO_IVA === impuesto.codigo).reduce((suma, impuesto) => suma + impuesto.valor, 0));
}

/** Lo que cuesta la línea al comprador: subtotal más todos sus impuestos (IVA, ICE e IRBPNR). */
export function calcularTotalLinea(linea: Pick<LineaComprobante, 'precioTotalSinImpuesto' | 'impuestos'>): number {
  return redondear(linea.precioTotalSinImpuesto + linea.impuestos.reduce((suma, impuesto) => suma + impuesto.valor, 0));
}

/** estab-ptoEmi-secuencial, p. ej. 001-001-000000123. */
export function armarNumero(comprobante: Pick<ResumenComprobante, 'establecimiento' | 'puntoEmision' | 'secuencial'>): string {
  return `${comprobante.establecimiento}-${comprobante.puntoEmision}-${comprobante.secuencial}`;
}

export function estaAutorizado(comprobante: Pick<ResumenComprobante, 'estado'>): boolean {
  return ESTADOS_AUTORIZADOS.includes(comprobante.estado);
}

export function tieneRide(comprobante: Pick<ResumenComprobante, 'estado'>): boolean {
  return ESTADOS_CON_RIDE.includes(comprobante.estado);
}

/** El XML más avanzado que existe: el autorizado si pasó por el SRI; si no, el generado. */
export function elegirEtapaXml(comprobante: Pick<ResumenComprobante, 'estado'>): EtapaXml {
  return tieneRide(comprobante) ? 'autorizado' : 'generado';
}

export function puedeReenviarCorreo(comprobante: Pick<ResumenComprobante, 'estado' | 'compradorCorreo'>): boolean {
  return estaAutorizado(comprobante) && !!comprobante.compradorCorreo;
}

export function puedeAnular(comprobante: Pick<ResumenComprobante, 'estado'>): boolean {
  return estaAutorizado(comprobante);
}

export function puedeReintentar(comprobante: Pick<ResumenComprobante, 'estado'>): boolean {
  return ESTADOS_REINTENTABLES.includes(comprobante.estado);
}

export const MOTIVO_ANULACION_MAXIMO = 300;
export const ERROR_MOTIVO_ANULACION = 'Escribe el motivo de la anulación.';
export const ERROR_MOTIVO_ANULACION_LARGO = `El motivo admite hasta ${MOTIVO_ANULACION_MAXIMO} caracteres.`;
export const ERROR_FECHA_ANULACION_FUTURA = 'La fecha de anulación no puede ser posterior a hoy.';
export const ERROR_ANULACION_SIN_ACEPTACION = 'El receptor debe aceptar la anulación en el portal del SRI antes de registrarla.';
export const ERROR_ANULACION_FUERA_DE_PLAZO = 'La fecha de anulación es posterior al plazo del SRI.';

/** hoy en aaaa-mm-dd (de Ecuador); las fechas en ese formato se comparan como texto. */
export function validarAnulacion(datos: DatosAnulacion, hoy: string, condicion: CondicionAnulacion | null = null): string[] {
  const errores: string[] = [];
  const motivo = datos.motivo.trim();
  if (!motivo) errores.push(ERROR_MOTIVO_ANULACION);
  if (motivo.length > MOTIVO_ANULACION_MAXIMO) errores.push(ERROR_MOTIVO_ANULACION_LARGO);
  if (datos.fechaAnulacion && datos.fechaAnulacion > hoy) errores.push(ERROR_FECHA_ANULACION_FUTURA);
  if (condicion?.fechaLimite && (datos.fechaAnulacion || hoy) > condicion.fechaLimite) errores.push(ERROR_ANULACION_FUERA_DE_PLAZO);
  if (condicion?.requiereAceptacion && !datos.aceptadaPorReceptor) errores.push(ERROR_ANULACION_SIN_ACEPTACION);
  return errores;
}
