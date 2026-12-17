import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, Icono, obligatorio } from '@facturacion-frontend/ui';
import { FachadaNotaDebito } from '../../aplicacion/fachada-nota-debito/fachada-nota-debito';
import type { MotivoDebito } from '../../dominio/nota-debito/interfaces/motivo-debito';

// Un cobro de la nota de débito (intereses, mora, gastos...): su razón y su valor sin impuestos.
@Component({
  selector: 'micro-emision-comprobantes-motivo-debito',
  imports: [Boton, CampoTexto, Icono, ReactiveFormsModule],
  templateUrl: './motivo-debito.html',
})
export class MotivoCobro implements OnInit {
  protected readonly fachada = inject(FachadaNotaDebito);
  private readonly destruccion = inject(DestroyRef);
  readonly motivo = input.required<MotivoDebito>();
  readonly numero = input.required<number>();

  protected readonly formulario = new FormGroup({
    razon: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    valor: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly prefijo = computed(() => `motivo-${this.motivo().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const { razon, valor } = this.motivo();
    this.formulario.setValue({ razon, valor });
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarMotivo({ clave: this.motivo().clave, ...this.formulario.getRawValue() }));
  }
}
