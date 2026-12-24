import { Component, DestroyRef, type OnInit, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, obligatorio, ValidarEnvio } from '@facturacion-frontend/ui';
import { FachadaGuiaRemision } from '../../aplicacion/fachada-guia-remision/fachada-guia-remision';
import type { DetalleGuia } from '../../dominio/guia-remision/interfaces/detalle-guia';

// Un bien que se lleva al destinatario: código, descripción y cantidad (la guía no lleva precios).
@Component({
  selector: 'micro-emision-comprobantes-detalle-guia',
  imports: [Boton, CampoTexto, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './detalle-guia.html',
})
export class DetalleDeGuia implements OnInit {
  protected readonly fachada = inject(FachadaGuiaRemision);
  private readonly destruccion = inject(DestroyRef);
  readonly destinatario = input.required<number>();
  readonly detalle = input.required<DetalleGuia>();
  readonly numero = input.required<number>();
  readonly guardado = output<void>();

  protected readonly formulario = new FormGroup({
    codigoPrincipal: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    descripcion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    cantidad: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly prefijo = computed(() => `guia-${this.destinatario()}-bien-${this.detalle().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const { codigoPrincipal, descripcion, cantidad } = this.detalle();
    this.formulario.setValue({ codigoPrincipal, descripcion, cantidad }, { emitEvent: false });
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarDetalle(this.destinatario(), { clave: this.detalle().clave, ...this.formulario.getRawValue() }));
  }
}
