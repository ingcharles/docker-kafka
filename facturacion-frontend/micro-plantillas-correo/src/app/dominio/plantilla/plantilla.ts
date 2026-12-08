// Plantilla del correo que recibe el comprador, propia de la empresa y por tipo de comprobante. Reglas puras, sin Angular.

/** Tipos con plantilla propia; GENERICO cubre a cualquier tipo que no tenga la suya. */
export const TIPOS_PLANTILLA = [
  'FACTURA',
  'NOTA_CREDITO',
  'NOTA_DEBITO',
  'GUIA_REMISION',
  'RETENCION',
  'LIQUIDACION_COMPRA',
  'GENERICO',
] as const;

export type TipoPlantilla = (typeof TIPOS_PLANTILLA)[number];

const NOMBRES_TIPO: Record<TipoPlantilla, string> = {
  FACTURA: 'Factura',
  NOTA_CREDITO: 'Nota de crédito',
  NOTA_DEBITO: 'Nota de débito',
  GUIA_REMISION: 'Guía de remisión',
  RETENCION: 'Comprobante de retención',
  LIQUIDACION_COMPRA: 'Liquidación de compra',
  GENERICO: 'Genérica (tipos sin plantilla propia)',
};

/** Límites de la API (PlantillaCorreoEmpresa en notificacion-service). */
export const ASUNTO_MAXIMO = 200;
export const HTML_MAXIMO = 100_000;
export const TEXTO_MAXIMO = 50_000;

export const ERROR_ASUNTO_OBLIGATORIO = 'Escribe el asunto del correo.';
export const ERROR_ASUNTO_LARGO = `El asunto admite hasta ${ASUNTO_MAXIMO} caracteres.`;
export const ERROR_HTML_OBLIGATORIO = 'Escribe el cuerpo HTML del correo.';
export const ERROR_HTML_LARGO = `El cuerpo HTML admite hasta ${HTML_MAXIMO} caracteres.`;
export const ERROR_TEXTO_LARGO = `El cuerpo en texto admite hasta ${TEXTO_MAXIMO} caracteres.`;

/** Lo que la persona edita y se envía al guardar o al pedir la vista previa. */
export interface DatosPlantilla {
  readonly asunto: string;
  readonly cuerpoHtml: string;
  readonly cuerpoTexto: string;
  readonly activa: boolean;
}

/** Plantilla propia guardada. */
export interface Plantilla extends DatosPlantilla {
  readonly id: string;
  readonly tipoComprobante: TipoPlantilla;
  readonly version: number;
  readonly creadoEn: string;
  readonly actualizadoEn: string;
}

export type AccionVersion = 'REEMPLAZADA' | 'ELIMINADA';

/** Versión anterior de una plantilla, en el historial. */
export interface VersionPlantilla extends DatosPlantilla {
  readonly version: number;
  readonly accion: AccionVersion;
  readonly registradoEn: string;
}

/** Variable que se puede escribir en la plantilla (`marcador` es el texto con dobles llaves). */
export interface VariablePlantilla {
  readonly nombre: string;
  readonly marcador: string;
  readonly descripcion: string;
}

/** Cómo quedaría el correo armado con datos de ejemplo. */
export interface VistaPrevia {
  readonly asunto: string;
  readonly html: string;
  readonly texto: string;
  readonly tieneLogo: boolean;
}

export function obtenerNombreTipo(tipo: TipoPlantilla): string {
  return NOMBRES_TIPO[tipo];
}

export function obtenerTextoAccion(accion: AccionVersion): string {
  return accion === 'ELIMINADA' ? 'Eliminada' : 'Reemplazada';
}

/** Deja los textos sin espacios sobrantes en los extremos; el cuerpo en texto vacío viaja como vacío. */
export function normalizarPlantilla(datos: DatosPlantilla): DatosPlantilla {
  return { asunto: datos.asunto.trim(), cuerpoHtml: datos.cuerpoHtml.trim(), cuerpoTexto: datos.cuerpoTexto.trim(), activa: datos.activa };
}

/** Errores que se pueden ver sin ir a la API (la API valida además las variables y limpia el HTML). */
export function validarPlantilla(datos: DatosPlantilla): string[] {
  const errores: string[] = [];
  if (datos.asunto.trim() === '') {
    errores.push(ERROR_ASUNTO_OBLIGATORIO);
  } else if (datos.asunto.trim().length > ASUNTO_MAXIMO) {
    errores.push(ERROR_ASUNTO_LARGO);
  }
  if (datos.cuerpoHtml.trim() === '') {
    errores.push(ERROR_HTML_OBLIGATORIO);
  } else if (datos.cuerpoHtml.trim().length > HTML_MAXIMO) {
    errores.push(ERROR_HTML_LARGO);
  }
  if (datos.cuerpoTexto.trim().length > TEXTO_MAXIMO) {
    errores.push(ERROR_TEXTO_LARGO);
  }
  return errores;
}
