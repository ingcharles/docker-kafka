/** Un comprobante que el SRI no autorizó o que sigue sin respuesta. */
export interface Observado {
  readonly id: string;
  readonly numero: string;
  readonly comprador: string;
  readonly motivo: string | null;
  readonly importeTotal: number;
}
