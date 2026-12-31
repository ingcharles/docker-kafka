import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { Arrastrable } from '../arrastrable/arrastrable';
import { Boton } from '../boton/boton';
import { ServicioConfirmacion } from './servicio-confirmacion';

/**
 * Diálogo modal común de confirmación. Se pone una vez en la raíz de cada micro (`<ui-confirmacion />`) y las pantallas
 * piden la confirmación con `ServicioConfirmacion.confirmar`. Usa el `<dialog>` nativo: es modal, bloquea el fondo,
 * cierra con Escape, devuelve el foco y funciona dentro del Shadow DOM de los micros sin dependencias.
 */
@Component({
  selector: 'ui-confirmacion',
  imports: [Arrastrable, Boton],
  templateUrl: './confirmacion.html',
})
export class Confirmacion {
  protected readonly servicio = inject(ServicioConfirmacion);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const abierta = this.servicio.solicitud() !== null;
      const elemento = this.dialogo().nativeElement;
      if (abierta && !elemento.open) {
        elemento.showModal();
      } else if (!abierta && elemento.open) {
        elemento.close();
      }
    });
  }

  protected cancelarConEscape(evento: Event): void {
    evento.preventDefault();
    this.servicio.responder(false);
  }

  protected cancelarSiPulsaFuera(evento: MouseEvent): void {
    if (evento.target === this.dialogo().nativeElement) {
      this.servicio.responder(false);
    }
  }
}
