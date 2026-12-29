/** El ticket de un comprobante ya emitido (comprobantes-service), en texto plano ajustado al papel de la empresa. */
import type { TicketImpreso } from './ticket-impreso';

export interface ImpresionTicket {
  obtenerTexto(id: string): Promise<TicketImpreso>;
}
