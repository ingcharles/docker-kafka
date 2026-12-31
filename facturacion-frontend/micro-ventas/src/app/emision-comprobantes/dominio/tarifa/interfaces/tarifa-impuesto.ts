import type { TipoTarifa } from '../../calculo/tipos/tipo-tarifa';

/** Fila vigente del catálogo de tarifas (Tablas 17, 18 y 19 del SRI) de comprobantes-service. */
export interface TarifaImpuesto {
  readonly impuestoCodigo: string;
  readonly codigoPorcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
  readonly tipoTarifa: TipoTarifa;
  readonly predeterminado?: boolean;
}
