/** Un cobro de la nota de débito (intereses, mora, gastos...): su razón y su valor sin impuestos. */
export interface MotivoDebito {
  readonly clave: number;
  readonly razon: string;
  readonly valor: number | null;
}
