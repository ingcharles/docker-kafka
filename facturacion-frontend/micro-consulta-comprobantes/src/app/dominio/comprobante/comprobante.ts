// Comprobante emitido tal como lo devuelve comprobantes-service, y qué se puede hacer con él según su estado.

export const ESTADOS_COMPROBANTE = [
  'BORRADOR', 'FIRMADO', 'FIRMA_FALLIDA', 'AUTORIZADO', 'NO_AUTORIZADO', 'NOTIFICADO', 'ANULADO', 'STOCK_INSUFICIENTE',
] as const;
export type EstadoComprobante = (typeof ESTADOS_COMPROBANTE)[number];

export const TIPOS_COMPROBANTE = ['FACTURA', 'LIQUIDACION_COMPRA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'GUIA_REMISION', 'RETENCION'] as const;
export type TipoComprobante = (typeof TIPOS_COMPROBANTE)[number];

const NOMBRES_ESTADO: Readonly<Record<EstadoComprobante, string>> = {
  BORRADOR: 'En proceso',
  FIRMADO: 'Firmado, enviando al SRI',
  FIRMA_FALLIDA: 'Falló la firma',
  AUTORIZADO: 'Autorizado',
  NO_AUTORIZADO: 'No autorizado',
  NOTIFICADO: 'Autorizado y enviado por correo',
  ANULADO: 'Anulado',
  STOCK_INSUFICIENTE: 'Sin stock suficiente',
};

const NOMBRES_TIPO: Readonly<Record<TipoComprobante, string>> = {
  FACTURA: 'Factura',
  LIQUIDACION_COMPRA: 'Liquidación de compra',
  NOTA_CREDITO: 'Nota de crédito',
  NOTA_DEBITO: 'Nota de débito',
  GUIA_REMISION: 'Guía de remisión',
  RETENCION: 'Retención',
};

/** Autorizado por el SRI (con o sin correo enviado): tiene XML autorizado y RIDE, y se puede anular o reenviar. */
const ESTADOS_AUTORIZADOS: readonly EstadoComprobante[] = ['AUTORIZADO', 'NOTIFICADO'];
/** Con validez tributaria en algún momento: hay RIDE que descargar. */
const ESTADOS_CON_RIDE: readonly EstadoComprobante[] = [...ESTADOS_AUTORIZADOS, 'ANULADO'];
/** El proceso se detuvo antes del SRI: el orquestador puede volver a mandar el último paso. */
const ESTADOS_REINTENTABLES: readonly EstadoComprobante[] = ['BORRADOR', 'FIRMADO', 'FIRMA_FALLIDA'];

export interface ResumenComprobante {
  readonly id: string;
  readonly tipoComprobante: TipoComprobante;
  readonly ambiente: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
  readonly secuencial: string;
  readonly claveAcceso: string;
  readonly fechaEmision: string;
  readonly compradorTipoIdentificacion: string;
  readonly compradorIdentificacion: string;
  readonly compradorRazonSocial: string;
  readonly compradorCorreo: string | null;
  readonly importeTotal: number;
  readonly estado: EstadoComprobante;
  readonly numeroAutorizacion: string | null;
  readonly fechaAutorizacion: string | null;
  readonly motivoRechazo: string | null;
  readonly anuladoEn: string | null;
  readonly motivoAnulacion: string | null;
}

export interface ImpuestoLinea {
  readonly codigo: string;
  readonly codigoPorcentaje: string;
  readonly tarifa: number;
  readonly baseImponible: number;
  readonly valor: number;
}

export interface LineaComprobante {
  readonly id: string;
  readonly codigoPrincipal: string;
  readonly descripcion: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly descuento: number;
  readonly precioTotalSinImpuesto: number;
  readonly impuestos: readonly ImpuestoLinea[];
}

export interface PagoComprobante {
  readonly formaPago: string;
  readonly total: number;
  readonly plazo: string | null;
  readonly unidadTiempo: string | null;
}

export interface CampoAdicional {
  readonly nombre: string;
  readonly valor: string;
}

export interface DetalleComprobante extends ResumenComprobante {
  readonly subtotalSinImpuestos: number;
  readonly totalDescuento: number;
  readonly compradorDireccion: string | null;
  readonly detalles: readonly LineaComprobante[];
  readonly pagos: readonly PagoComprobante[];
  readonly camposAdicionales: readonly CampoAdicional[];
}

/** Filtros del listado; vacíos = sin filtro. Fechas aaaa-mm-dd (de emisión). */
export interface FiltrosComprobantes {
  readonly q?: string;
  readonly tipo?: TipoComprobante;
  readonly estado?: EstadoComprobante;
  readonly desde?: string;
  readonly hasta?: string;
}

/** Etapas del XML que se pueden descargar (tipo=generado | firmado | autorizado). */
export type EtapaXml = 'generado' | 'firmado' | 'autorizado';

export function obtenerNombreEstado(estado: EstadoComprobante): string {
  return NOMBRES_ESTADO[estado] ?? estado;
}

export function obtenerNombreTipo(tipo: TipoComprobante): string {
  return NOMBRES_TIPO[tipo] ?? tipo;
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

/** Anulación: se registra después de anularlo en el portal del SRI. */
export interface DatosAnulacion {
  readonly motivo: string;
  /** aaaa-mm-dd; vacío = hoy. */
  readonly fechaAnulacion: string;
}

export const MOTIVO_ANULACION_MAXIMO = 300;
export const ERROR_MOTIVO_ANULACION = 'Escribe el motivo de la anulación.';
export const ERROR_MOTIVO_ANULACION_LARGO = `El motivo admite hasta ${MOTIVO_ANULACION_MAXIMO} caracteres.`;
export const ERROR_FECHA_ANULACION_FUTURA = 'La fecha de anulación no puede ser posterior a hoy.';

/** hoy en aaaa-mm-dd (de Ecuador); las fechas en ese formato se comparan como texto. */
export function validarAnulacion(datos: DatosAnulacion, hoy: string): string[] {
  const errores: string[] = [];
  const motivo = datos.motivo.trim();
  if (!motivo) errores.push(ERROR_MOTIVO_ANULACION);
  if (motivo.length > MOTIVO_ANULACION_MAXIMO) errores.push(ERROR_MOTIVO_ANULACION_LARGO);
  if (datos.fechaAnulacion && datos.fechaAnulacion > hoy) errores.push(ERROR_FECHA_ANULACION_FUTURA);
  return errores;
}
