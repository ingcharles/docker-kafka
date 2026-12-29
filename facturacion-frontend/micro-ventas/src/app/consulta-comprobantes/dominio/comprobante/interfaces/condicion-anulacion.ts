/** Lo que el SRI permite para anular un comprobante; lo calcula el servidor. */
export interface CondicionAnulacion {
  readonly permitida: boolean;
  readonly motivo: string | null;
  /** aaaa-mm-dd; null = sin plazo. */
  readonly fechaLimite: string | null;
  readonly requiereAceptacion: boolean;
}
