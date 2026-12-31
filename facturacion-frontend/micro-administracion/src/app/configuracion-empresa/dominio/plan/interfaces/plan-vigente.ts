/** `comprobantesIncluidos` y `disponibles` son null en un plan sin tope; las fechas son `AAAA-MM-DD`. */
export interface PlanVigente {
  readonly id: string;
  /** null: el cupo vale para todos los establecimientos. */
  readonly establecimiento: string | null;
  readonly planDescripcion: string;
  readonly comprobantesIncluidos: number | null;
  readonly consumidos: number;
  readonly disponibles: number | null;
  readonly vigenteDesde: string;
  readonly vigenteHasta: string;
}
