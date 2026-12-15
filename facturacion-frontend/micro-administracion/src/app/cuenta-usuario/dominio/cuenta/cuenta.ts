import type { ApiKey } from './interfaces/api-key';
// Modelos y reglas puras de la cuenta del usuario (sin Angular ni HTTP).

export const TEXTO_TODA_LA_EMPRESA = 'Toda la empresa';
export const TEXTO_VIGENTE = 'Vigente';
export const TEXTO_REVOCADA = 'Revocada';
export const TEXTO_VENCIDA = 'Vencida';

/** El alcance de un acceso: toda la empresa, un establecimiento o un punto de emisión (`001-002`). */
export function describirAlcance(establecimiento?: string | null, puntoEmision?: string | null): string {
  if (establecimiento && puntoEmision) {
    return `${establecimiento}-${puntoEmision}`;
  }
  return establecimiento ? `Establecimiento ${establecimiento}` : TEXTO_TODA_LA_EMPRESA;
}

/** Revocada y vencida se distinguen para que quien la ve sepa si hay algo que hacer. */
export function describirEstado(apiKey: Pick<ApiKey, 'revocada' | 'fechaExpiracion'>, ahora: number = Date.now()): string {
  if (apiKey.revocada) {
    return TEXTO_REVOCADA;
  }
  return Date.parse(apiKey.fechaExpiracion) <= ahora ? TEXTO_VENCIDA : TEXTO_VIGENTE;
}
