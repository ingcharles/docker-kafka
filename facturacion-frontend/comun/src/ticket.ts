// Ticket (recibo corto) para impresora de recibos: GET /comprobantes/{id}/ticket de comprobantes-service.
/** Cabecera con el ancho (mm) con que salió el ticket: el de la empresa, configurado en «Datos de la empresa». */
export const CABECERA_ANCHO_TICKET = 'Ancho-Ticket-Mm';
/** Con el que se ajusta la página si la cabecera no llega. */
export const ANCHO_TICKET_POR_DEFECTO_MM = 80;

export function leerAnchoTicket(cabecera: string | null): number {
  const milimetros = Number(cabecera);
  return Number.isInteger(milimetros) && milimetros > 0 ? milimetros : ANCHO_TICKET_POR_DEFECTO_MM;
}

/** Los tipos que tienen ticket: la guía de remisión y la retención responden 400. */
const TIPOS_CON_TICKET: readonly string[] = ['FACTURA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'LIQUIDACION_COMPRA'];

export function tieneTicket(tipoComprobante: string): boolean {
  return TIPOS_CON_TICKET.includes(tipoComprobante);
}
