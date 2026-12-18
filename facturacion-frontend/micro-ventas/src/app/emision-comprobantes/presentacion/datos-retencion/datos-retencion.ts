import { Component, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CampoTexto, conFormato, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import { PATRON_PERIODO_FISCAL } from '../../dominio/retencion/retencion';

const MENSAJE_PERIODO = 'El período fiscal es de la forma 12/2026.';
const SI = 'SI';
const NO = 'NO';

// El período fiscal de la retención y si el sujeto retenido es parte relacionada.
@Component({
  selector: 'micro-emision-comprobantes-datos-retencion',
  imports: [CampoTexto, ReactiveFormsModule, Selector],
  templateUrl: './datos-retencion.html',
})
export class DatosRetencion {
  protected readonly fachada = inject(FachadaRetencion);

  protected readonly formulario = new FormGroup({
    periodoFiscal: new FormControl(this.fachada.periodoFiscal(), { nonNullable: true, validators: [obligatorio, conFormato(PATRON_PERIODO_FISCAL, MENSAJE_PERIODO)] }),
    parteRelacionada: new FormControl(this.fachada.parteRelacionada() ? SI : NO, { nonNullable: true }),
  });
  protected readonly opcionesRelacionada: readonly OpcionSelector[] = [{ valor: NO, texto: 'No' }, { valor: SI, texto: 'Sí' }];

  constructor() {
    // Al intentar emitir, los campos con error se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
    // La fachada manda: tras "otra retención" el período vuelve al del mes actual sin avisar el cambio.
    effect(() => {
      const periodo = this.fachada.periodoFiscal();
      if (this.formulario.controls.periodoFiscal.value !== periodo) {
        this.formulario.controls.periodoFiscal.setValue(periodo, { emitEvent: false });
      }
    });
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const { periodoFiscal, parteRelacionada } = this.formulario.getRawValue();
      this.fachada.cambiarPeriodo(periodoFiscal);
      this.fachada.cambiarParteRelacionada(parteRelacionada === SI);
    });
  }
}
