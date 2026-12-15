import type { TipoTarifa } from '../tipos/tipo-tarifa';

export interface ImpuestoLinea {
  readonly codigo: string;
  readonly codigoPorcentaje: string;
  readonly tipoTarifa: TipoTarifa;
  readonly tarifa: number;
}
