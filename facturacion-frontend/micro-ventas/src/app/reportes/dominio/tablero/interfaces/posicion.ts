/** Un renglón de una clasificación (cliente, ítem, forma de pago o período) con su importe. */
export interface Posicion {
  readonly nombre: string;
  readonly valor: number;
}
