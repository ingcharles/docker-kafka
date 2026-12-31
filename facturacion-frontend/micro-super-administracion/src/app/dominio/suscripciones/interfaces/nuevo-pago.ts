export interface NuevoPago {
  readonly formaPago: string;
  /** Importes como los escribe la persona; la coma vale como punto. */
  readonly valor: string;
  readonly valorRetenido: string;
  readonly referencia: string;
  /** `aaaa-mm-dd`; vacío es hoy. */
  readonly pagadoEn: string;
}
