/** Lo que se escribe al agregar o cambiar una forma de pago (la clave la pone la fachada). */
export interface DatosPago {
  readonly formaPago: string;
  readonly total: number | null;
  /** Solo para pagos a plazo: van juntos o ninguno. */
  readonly plazo: string;
  readonly unidadTiempo: string;
}
