import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, Icono, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { PagoComprobante } from '../../dominio/factura/interfaces/pago-comprobante';

// Una forma de pago. Con una sola, su valor es el total de la factura y no se edita.
@Component({
  selector: 'micro-emision-comprobantes-pago-factura',
  imports: [Boton, CampoTexto, Icono, ReactiveFormsModule, Selector],
  templateUrl: './pago-factura.html',
})
export class PagoFactura implements OnInit {
  protected readonly fachada = inject(FachadaFactura);
  private readonly destruccion = inject(DestroyRef);
  readonly pago = input.required<PagoComprobante>();
  readonly numero = input.required<number>();
  /** Única forma de pago: su valor lo pone la fachada (el total). */
  readonly unica = input.required<boolean>();

  protected readonly formulario = new FormGroup({
    formaPago: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    total: new FormControl<number | null>(null, [obligatorio]),
    plazo: new FormControl('', { nonNullable: true }),
    unidadTiempo: new FormControl('', { nonNullable: true }),
  });
  protected readonly opcionesForma = computed<readonly OpcionSelector[]>(() =>
    this.fachada.formasPago().map((forma) => ({ valor: forma.codigo, texto: `${forma.codigo} · ${forma.descripcion}` })),
  );
  protected readonly prefijo = computed(() => `pago-${this.pago().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });

    // Si queda como única forma de pago, su valor sigue al total y no se edita; si hay varias, se reparte a mano.
    effect(() => {
      const total = this.formulario.controls.total;
      if (this.unica()) {
        total.setValue(this.pago().total, { emitEvent: false });
        total.disable({ emitEvent: false });
      } else {
        total.enable({ emitEvent: false });
      }
    });
  }

  ngOnInit(): void {
    const { formaPago, total, plazo, unidadTiempo } = this.pago();
    this.formulario.patchValue({ formaPago, total, plazo, unidadTiempo }, { emitEvent: false });
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarPago({ clave: this.pago().clave, ...this.formulario.getRawValue() }));
  }
}
