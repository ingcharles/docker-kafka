import { Component, inject, input, signal } from '@angular/core';
import { ANCHOS_TICKET_MM } from '@facturacion-frontend/comun';
import { Alerta, Boton, imprimirTexto } from '@facturacion-frontend/ui';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { IMPRESION_TICKET } from '../../aplicacion/puertos';

// Botones para imprimir el ticket de un comprobante recién emitido, uno por ancho de papel. El ticket se puede pedir en cualquier estado.
@Component({
  selector: 'micro-emision-comprobantes-impresion-ticket',
  imports: [Alerta, Boton],
  templateUrl: './impresion-ticket.html',
})
export class ImpresionTicket {
  private readonly impresion = inject(IMPRESION_TICKET);

  readonly comprobanteId = input.required<string>();
  protected readonly anchos = ANCHOS_TICKET_MM;
  protected readonly error = signal('');

  protected async imprimir(anchoMm: number): Promise<void> {
    this.error.set('');
    try {
      imprimirTexto(await this.impresion.obtenerTexto(this.comprobanteId(), anchoMm), anchoMm);
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    }
  }
}
