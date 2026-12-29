import { Component, inject, input, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { Alerta, Boton, imprimirTexto } from '@facturacion-frontend/ui';
import { IMPRESION_TICKET } from '../../aplicacion/puertos';

// Botón para imprimir el ticket de un comprobante recién emitido, con el ancho de papel de la empresa. Se puede pedir en cualquier estado.
@Component({
  selector: 'micro-emision-comprobantes-impresion-ticket',
  imports: [Alerta, Boton],
  templateUrl: './impresion-ticket.html',
})
export class ImpresionTicket {
  private readonly impresion = inject(IMPRESION_TICKET);

  readonly comprobanteId = input.required<string>();
  protected readonly error = signal('');

  protected async imprimir(): Promise<void> {
    this.error.set('');
    try {
      const { texto, anchoMm } = await this.impresion.obtenerTexto(this.comprobanteId());
      imprimirTexto(texto, anchoMm);
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    }
  }
}
