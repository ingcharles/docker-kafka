import { Component, inject, input, signal } from '@angular/core';
import { Alerta, Boton, VisorPdf } from '@facturacion-frontend/ui';
import { LECTURA_RIDE } from '../../aplicacion/puertos';
import { describirErrorRide, esRidePendiente } from '../../dominio/ride/ride';

// Botón para ver el RIDE de un comprobante recién emitido; el visor permite imprimirlo y descargarlo.
@Component({
  selector: 'micro-emision-comprobantes-ver-ride',
  imports: [Alerta, Boton, VisorPdf],
  templateUrl: './ver-ride.html',
})
export class VerRide {
  private readonly lectura = inject(LECTURA_RIDE);

  readonly comprobanteId = input.required<string>();
  readonly numero = input.required<string>();
  protected readonly contenido = signal<Blob | null>(null);
  protected readonly aviso = signal('');
  protected readonly pendiente = signal(false);

  protected async ver(): Promise<void> {
    this.aviso.set('');
    try {
      this.contenido.set(await this.lectura.obtener(this.comprobanteId()));
    } catch (error) {
      this.pendiente.set(esRidePendiente(error));
      this.aviso.set(describirErrorRide(error));
    }
  }
}
