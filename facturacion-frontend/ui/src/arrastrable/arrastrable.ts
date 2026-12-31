import { Directive, ElementRef, inject, input } from '@angular/core';
import { Arrastre } from './arrastre';

/** Deja mover un `<dialog>` arrastrando el elemento marcado con la clase `zona-arrastre`; con `false` queda fijo. */
@Directive({
  selector: 'dialog[uiArrastrable]',
  host: {
    '[class.arrastrable]': 'uiArrastrable()',
    '(pointerdown)': 'iniciar($event)',
    '(pointermove)': 'arrastre.mover($event)',
    '(pointerup)': 'arrastre.soltar()',
    '(pointercancel)': 'arrastre.soltar()',
    '(close)': 'arrastre.restablecer()',
  },
})
export class Arrastrable {
  readonly uiArrastrable = input.required<boolean>();
  protected readonly arrastre = new Arrastre(inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement);

  protected iniciar(evento: PointerEvent): void {
    if (this.uiArrastrable()) {
      this.arrastre.iniciar(evento);
    }
  }
}
