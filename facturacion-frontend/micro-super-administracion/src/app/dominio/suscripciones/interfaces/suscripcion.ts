import type { EstadoSuscripcion } from '../tipos/estado-suscripcion';

/** `comprobantesIncluidos` es null en un plan sin tope; las fechas son null hasta que se paga. */
export interface Suscripcion {
  readonly id: string;
  readonly ruc: string;
  readonly establecimiento: string | null;
  readonly planDescripcion: string;
  readonly comprobantesIncluidos: number | null;
  readonly consumidos: number;
  readonly total: number;
  readonly saldo: number;
  readonly estado: EstadoSuscripcion;
  readonly vigenteDesde: string | null;
  readonly vigenteHasta: string | null;
  readonly compradorRazonSocial: string;
}
