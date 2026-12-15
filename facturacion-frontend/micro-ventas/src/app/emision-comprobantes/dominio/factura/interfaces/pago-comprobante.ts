export interface PagoComprobante {
  /** Identifica la forma de pago en la pantalla. */
  readonly clave: number;
  readonly formaPago: string;
  readonly total: number | null;
  /** Solo para pagos a plazo: van juntos o ninguno. */
  readonly plazo: string;
  readonly unidadTiempo: string;
}
