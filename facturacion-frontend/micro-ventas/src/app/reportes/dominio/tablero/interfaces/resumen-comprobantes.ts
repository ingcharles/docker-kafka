/** Conteos de los comprobantes del período (GET /reportes/resumen). */
export interface ResumenComprobantes {
  readonly total: number;
  readonly autorizados: number;
  readonly rechazados: number;
  readonly pendientes: number;
  readonly anulados: number;
}
