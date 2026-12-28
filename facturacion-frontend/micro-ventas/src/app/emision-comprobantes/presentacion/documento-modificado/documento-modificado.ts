import { BuscadorFactura } from '../buscador/buscador';
import { Component, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CampoTexto, conFormato, obligatorio } from '@facturacion-frontend/ui';
import { FachadaNotaCredito } from '../../aplicacion/fachada-nota-credito/fachada-nota-credito';
import { ERROR_NUMERO_DOCUMENTO, PATRON_NUMERO_DOCUMENTO } from '../../dominio/nota-credito/nota-credito';

// La factura que corrige la nota de crédito: su número, la fecha en que se emitió y el motivo de la nota.
@Component({
  selector: 'micro-emision-comprobantes-documento-modificado',
  imports: [BuscadorFactura, CampoTexto, ReactiveFormsModule],
  templateUrl: './documento-modificado.html',
})
export class DocumentoCorregido {
  protected readonly fachada = inject(FachadaNotaCredito);
  /** La nota de crédito pide el motivo general; la de débito lleva el de cada cobro. */
  readonly conMotivo = input(true);

  protected readonly formulario = new FormGroup({
    numero: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_NUMERO_DOCUMENTO, ERROR_NUMERO_DOCUMENTO)] }),
    fecha: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    motivo: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // El motivo es obligatorio solo cuando se pide.
    effect(() => {
      const motivo = this.formulario.controls.motivo;
      if (this.conMotivo()) {
        motivo.addValidators(obligatorio);
      } else {
        motivo.removeValidators(obligatorio);
      }
      motivo.updateValueAndValidity({ emitEvent: false });
    });
    // Al intentar emitir, los campos con error de esta sección se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
    // Tras "otra nota" la fachada vuelve el documento a vacío y el formulario lo refleja sin avisar el cambio.
    effect(() => {
      const documento = this.fachada.documento();
      if (JSON.stringify(documento) !== JSON.stringify(this.formulario.getRawValue())) {
        this.formulario.setValue({ ...documento }, { emitEvent: false });
      }
    });
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.fachada.cambiarDocumento(this.formulario.getRawValue()));
  }
}
