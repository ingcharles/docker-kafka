export interface ImpuestoLinea {
  readonly codigo: string;
  readonly codigoPorcentaje: string;
  readonly tarifa: number;
  readonly baseImponible: number;
  readonly valor: number;
}
