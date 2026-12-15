import { Directive, ElementRef, inject, output } from '@angular/core';
import { FormGroupDirective } from '@angular/forms';
import { exigirFormularioValido } from './formulario';

/**
 * Se pone en un `<form [formGroup]>`: al enviarlo marca los campos con error en rojo (con su mensaje) y lleva el foco
 * al primero; solo si el formulario es válido emite `uiEnviar`. Reemplaza al `(submit)` de la pantalla:
 * `<form [formGroup]="formulario" uiValidar (uiEnviar)="guardar()">`.
 */
@Directive({
  selector: 'form[formGroup][uiValidar]',
  host: { '(submit)': 'alEnviar($event)', novalidate: '' },
})
export class ValidarEnvio {
  readonly uiEnviar = output<void>();
  private readonly formulario = inject(FormGroupDirective);
  private readonly elemento = inject<ElementRef<HTMLFormElement>>(ElementRef);

  protected alEnviar(evento: Event): void {
    evento.preventDefault();
    if (exigirFormularioValido(this.formulario.control, this.elemento.nativeElement)) {
      this.uiEnviar.emit();
    }
  }
}
