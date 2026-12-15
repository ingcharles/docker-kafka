import type { Agrupacion } from '../tipos/agrupacion';

export interface FiltrosReporte {
  desde: string;
  hasta: string;
  agrupar: Agrupacion;
  tipo: string;
  establecimiento: string;
  puntoEmision: string;
}
