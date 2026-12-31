export interface PagoSuscripcion {
  readonly id: string;
  readonly formaPago: string;
  readonly valor: number;
  readonly valorRetenido: number;
  readonly referencia: string | null;
  readonly pagadoEn: string;
}
