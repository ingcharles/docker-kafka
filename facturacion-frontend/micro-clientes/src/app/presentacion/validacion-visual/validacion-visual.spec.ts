import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CampoTexto, Selector, ValidarEnvio, conFormato, obligatorio } from '@facturacion-frontend/ui';
import { describe, expect, it } from 'vitest';

@Component({
  selector: 'prueba-formulario',
  imports: [CampoTexto, Selector, ReactiveFormsModule, ValidarEnvio],
  template: `
    <form [formGroup]="formulario" uiValidar (uiEnviar)="enviar()">
      <ui-campo-texto etiqueta="Nombre" identificador="nombre" formControlName="nombre" />
      <ui-campo-texto etiqueta="Correo" identificador="correo" formControlName="correo" />
      <ui-selector etiqueta="Tipo" identificador="tipo" [opciones]="opciones" marcador="Elige…" formControlName="tipo" />
      <button type="submit" id="enviar">Enviar</button>
    </form>
  `,
})
class PruebaFormulario {
  readonly enviados = signal(0);
  readonly opciones = [{ valor: 'a', texto: 'A' }];
  readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    correo: new FormControl('', { nonNullable: true, validators: [Validators.email, conFormato(/^.+@.+$/, 'Formato propio')] }),
    tipo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });
  enviar(): void {
    this.enviados.update((n) => n + 1);
  }
}

// Prueba de los componentes de campo de ui con un formulario real (ui no tiene entorno de Angular: se prueba aquí, con su copia).
describe('Validación visual de los campos', () => {
  it('deberia marcar en rojo los campos obligatorios vacios al enviar y no emitir', async () => {
    const fixture = TestBed.createComponent(PruebaFormulario);
    fixture.detectChanges();
    await fixture.whenStable();
    const raiz = fixture.nativeElement as HTMLElement;

    expect(raiz.querySelectorAll('label.invalido').length).toBe(0);
    expect(raiz.querySelectorAll('.marca-requerido').length).toBe(2); // nombre y tipo

    (raiz.querySelector('#enviar') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.enviados()).toBe(0);
    expect(raiz.querySelectorAll('label.invalido').length).toBe(2);
    expect(raiz.querySelector('input[aria-invalid="true"]')).not.toBeNull();
    expect(raiz.querySelector('.campo-error')?.textContent).toContain('obligatorio');
  });

  it('deberia quitar el error al escribir un valor valido y emitir al enviar', async () => {
    const fixture = TestBed.createComponent(PruebaFormulario);
    fixture.detectChanges();
    await fixture.whenStable();
    const raiz = fixture.nativeElement as HTMLElement;
    const formulario = fixture.componentInstance.formulario;

    (raiz.querySelector('#enviar') as HTMLButtonElement).click();
    fixture.detectChanges();
    formulario.setValue({ nombre: 'Ana', correo: '', tipo: 'a' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(raiz.querySelectorAll('label.invalido').length).toBe(0);

    (raiz.querySelector('#enviar') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.enviados()).toBe(1);
  });

  it('deberia mostrar el mensaje de un validador de formato', async () => {
    const fixture = TestBed.createComponent(PruebaFormulario);
    fixture.detectChanges();
    await fixture.whenStable();
    const raiz = fixture.nativeElement as HTMLElement;
    const formulario = fixture.componentInstance.formulario;
    formulario.controls.correo.setValue('sin-arroba');
    formulario.controls.correo.markAsTouched();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(raiz.textContent).toContain('Formato propio'); // el mensaje del validador propio se muestra tal cual
  });
});
