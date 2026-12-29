/** El ticket de un comprobante, listo para imprimir. */
export interface TicketImpreso {
  texto: string;
  /** Ancho (mm) del papel con que se armó. */
  anchoMm: number;
}
