import type { ElementoCatalogo } from '@facturacion-frontend/comun';
import type { DatosEmpresa } from './tipos/datos-empresa';
// Modelo y reglas de la empresa emisora. Dominio puro: sin Angular ni acceso a la API.
export const ERROR_RAZON_SOCIAL = 'La razón social es obligatoria.';
export const ERROR_DIRECCION_MATRIZ = 'La dirección de la matriz es obligatoria.';
export const ERROR_AMBIENTE = 'Elige el ambiente del SRI.';
export const ERROR_CONTRIBUYENTE_ESPECIAL = 'Indica el número de resolución de contribuyente especial.';
export const ERROR_GRAN_CONTRIBUYENTE = 'Indica el número de resolución de gran contribuyente.';
export const ERROR_AGENTE_RETENCION = 'El número de resolución de agente de retención va sin ceros a la izquierda (hasta 8 dígitos).';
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
  if (datos.ambiente.trim() === '') {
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
  if (!TRES_DIGITOS.test(datos.establecimientoDefecto) || !TRES_DIGITOS.test(datos.puntoEmisionDefecto)) {
    errores.push(ERROR_CODIGO_DEFECTO);
  }
  return errores;
}

/** El color vacío es válido: se usa el de la plataforma. */
/** Sin color propio, el RIDE (RideGenerador) y la aplicación usan el mismo índigo. */
export const TONO_RIDE_PLATAFORMA = '#4338ca';
export const CODIGO_COLOR_PLATAFORMA = 'INDIGO';
export const TEXTO_RIDE_PLATAFORMA = 'El de la plataforma (índigo)';
export const TEXTO_INTERFAZ_PLATAFORMA = 'El de la plataforma (índigo)';
/** Sin ancho propio, el servidor arma el ticket de 80 mm. */
export const TEXTO_ANCHO_PLATAFORMA = 'El habitual (80 mm)';

/** Los colores del catálogo, precedidos del de la plataforma; un tono guardado que no está en el catálogo se conserva como opción. */
export function armarOpcionesColorRide(colores: readonly ElementoCatalogo[], actual: string): readonly ElementoCatalogo[] {
  const propio = actual !== '' && !colores.some((color) => color.valor === actual) ? [{ valor: actual, texto: `Personalizado (${actual})` }] : [];
  return [{ valor: '', texto: TEXTO_RIDE_PLATAFORMA }, ...colores, ...propio];
}

export function validarColor(color: string): string[] {
  return color === '' || COLOR_HEX.test(color) ? [] : [ERROR_COLOR];
}
