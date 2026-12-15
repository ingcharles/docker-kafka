import type { EstadoComprobante } from '../tipos/estado-comprobante';

/** Filtros del listado; vacíos = sin filtro. Fechas aaaa-mm-dd (de emisión). */
export interface FiltrosComprobantes {
  readonly q?: string;
  readonly tipo?: string;
  readonly estado?: EstadoComprobante;
  readonly desde?: string;
  readonly hasta?: string;
}
