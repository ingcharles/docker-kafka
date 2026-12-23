// Ticket (recibo corto) para impresora de recibos: GET /comprobantes/{id}/ticket de comprobantes-service.
/** Anchos de papel (mm) que la API tiene configurados por defecto (`ticket.anchos`); el primero es el habitual. */
export const ANCHOS_TICKET_MM = [80, 58] as const;

/** Los tipos que tienen ticket: la guía de remisión y la retención responden 400. */
const TIPOS_CON_TICKET: readonly string[] = ['FACTURA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'LIQUIDACION_COMPRA'];

export function tieneTicket(tipoComprobante: string): boolean {
  return TIPOS_CON_TICKET.includes(tipoComprobante);
}
