// Modelo y reglas de la empresa emisora. Dominio puro: sin Angular ni acceso a la API.
export const AMBIENTES = ['PRUEBAS', 'PRODUCCION'] as const;
export type Ambiente = (typeof AMBIENTES)[number];

/** Anexo 22: régimen RIMPE de la empresa; null si no es RIMPE. */
export const REGIMENES_RIMPE = ['RIMPE', 'NEGOCIO_POPULAR'] as const;
export type RegimenRimpe = (typeof REGIMENES_RIMPE)[number];

export interface Empresa {
  readonly id: string;
  readonly ruc: string;
  readonly razonSocial: string;
  readonly nombreComercial: string | null;
  readonly direccionMatriz: string;
  readonly obligadoContabilidad: boolean;
  readonly contribuyenteEspecial: boolean;
  readonly numeroContribuyenteEspecial: string | null;
  readonly esGranContribuyente: boolean;
  readonly numeroResolucionGranContribuyente: string | null;
  /** Anexo 21: número de resolución de agente de retención, sin ceros a la izquierda; null si no lo es. */
  readonly agenteRetencion: string | null;
  readonly regimenRimpe: RegimenRimpe | null;
  readonly ambiente: Ambiente;
  readonly establecimientoDefecto: string;
  readonly puntoEmisionDefecto: string;
  readonly activo: boolean;
}

/** Lo que el usuario puede cambiar: el RUC no se cambia. */
export type DatosEmpresa = Omit<Empresa, 'id' | 'ruc'>;

export const ERROR_RAZON_SOCIAL = 'La razón social es obligatoria.';
export const ERROR_DIRECCION_MATRIZ = 'La dirección de la matriz es obligatoria.';
export const ERROR_AMBIENTE = 'Elige el ambiente: pruebas o producción.';
export const ERROR_CONTRIBUYENTE_ESPECIAL = 'Indica el número de resolución de contribuyente especial.';
export const ERROR_GRAN_CONTRIBUYENTE = 'Indica el número de resolución de gran contribuyente.';
export const ERROR_AGENTE_RETENCION = 'El número de resolución de agente de retención va sin ceros a la izquierda (hasta 8 dígitos).';
export const ERROR_REGIMEN_RIMPE = 'Elige el régimen RIMPE: emprendedor o negocio popular.';
export const ERROR_CODIGO_DEFECTO = 'El establecimiento y el punto de emisión por defecto son de 3 dígitos.';
export const ERROR_COLOR = 'El color debe ser #rrggbb, por ejemplo #1a73e8.';

export const TRES_DIGITOS = /^\d{3}$/;
export const COLOR_HEX = /^#[0-9a-fA-F]{6}$/;
export const RESOLUCION_AGENTE = /^[1-9]\d{0,7}$/;

export function validarEmpresa(datos: DatosEmpresa): string[] {
  const errores: string[] = [];
  if (datos.razonSocial.trim() === '') {
    errores.push(ERROR_RAZON_SOCIAL);
  }
  if (datos.direccionMatriz.trim() === '') {
    errores.push(ERROR_DIRECCION_MATRIZ);
  }
  if (!AMBIENTES.includes(datos.ambiente)) {
    errores.push(ERROR_AMBIENTE);
  }
  if (datos.contribuyenteEspecial && (datos.numeroContribuyenteEspecial ?? '').trim() === '') {
    errores.push(ERROR_CONTRIBUYENTE_ESPECIAL);
  }
  if (datos.esGranContribuyente && (datos.numeroResolucionGranContribuyente ?? '').trim() === '') {
    errores.push(ERROR_GRAN_CONTRIBUYENTE);
  }
  if (datos.agenteRetencion !== null && !RESOLUCION_AGENTE.test(datos.agenteRetencion)) {
    errores.push(ERROR_AGENTE_RETENCION);
  }
  if (datos.regimenRimpe !== null && !REGIMENES_RIMPE.includes(datos.regimenRimpe)) {
    errores.push(ERROR_REGIMEN_RIMPE);
  }
  if (!TRES_DIGITOS.test(datos.establecimientoDefecto) || !TRES_DIGITOS.test(datos.puntoEmisionDefecto)) {
    errores.push(ERROR_CODIGO_DEFECTO);
  }
  return errores;
}

/** El color vacío es válido: se usa el de la plataforma. */
export function validarColor(color: string): string[] {
  return color === '' || COLOR_HEX.test(color) ? [] : [ERROR_COLOR];
}
