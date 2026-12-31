export interface TarifaImpuesto {
  readonly impuestoCodigo: string;
  readonly codigoPorcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
  readonly predeterminado?: boolean;
}
