import { formatearFecha } from '@facturacion-frontend/comun';
import type { PlanVigente } from './interfaces/plan-vigente';

export const TEXTO_SIN_TOPE = 'Sin tope';
export const TEXTO_TODOS_LOS_ESTABLECIMIENTOS = 'Todos';
/** Una fecha sola se lee a mediodía para que la zona horaria no la corra al día anterior. */
const HORA_DE_LECTURA = 'T12:00:00Z';

export function describirConsumo({ consumidos, comprobantesIncluidos }: PlanVigente): string {
  return comprobantesIncluidos === null ? `${consumidos}` : `${consumidos} de ${comprobantesIncluidos}`;
}

export function describirDisponibles({ disponibles }: PlanVigente): string {
  return disponibles === null ? TEXTO_SIN_TOPE : `${disponibles}`;
}

export function describirEstablecimiento({ establecimiento }: PlanVigente): string {
  return establecimiento ?? TEXTO_TODOS_LOS_ESTABLECIMIENTOS;
}

export function describirVigencia({ vigenteDesde, vigenteHasta }: PlanVigente): string {
  return `${formatearFecha(`${vigenteDesde}${HORA_DE_LECTURA}`)} – ${formatearFecha(`${vigenteHasta}${HORA_DE_LECTURA}`)}`;
}

/** Hay planes pero a ninguno le queda cupo. */
export function estaSinCupo(planes: readonly PlanVigente[]): boolean {
  return planes.length > 0 && planes.every((plan) => plan.disponibles === 0);
}
