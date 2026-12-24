import { Component, DestroyRef, type OnInit, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Boton, CampoTexto, obligatorio, Selector, type OpcionSelector, ValidarEnvio } from '@facturacion-frontend/ui';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import type { ImpuestoDocumento } from '../../dominio/retencion/interfaces/impuesto-documento';
import { armarClaveTarifa, calcularValorImpuesto, leerClaveTarifa } from '../../dominio/retencion/retencion';

// Un impuesto del documento sustento: el impuesto con su tarifa (del catálogo), la base y el valor que resulta.
@Component({
  selector: 'micro-emision-comprobantes-impuesto-documento',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, ValidarEnvio],
  templateUrl: './impuesto-documento.html',
})
export class ImpuestoDelDocumento implements OnInit {
  protected readonly fachada = inject(FachadaRetencion);
  private readonly destruccion = inject(DestroyRef);
  readonly documento = input.required<number>();
  readonly impuesto = input.required<ImpuestoDocumento>();
  readonly numero = input.required<number>();
  readonly guardado = output<void>();

  protected readonly formulario = new FormGroup({
    tarifa: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    base: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly opcionesTarifa = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tarifas().map((tarifa) => ({ valor: armarClaveTarifa(tarifa.impuestoCodigo, tarifa.codigoPorcentaje), texto: tarifa.descripcion })),
  );
  protected readonly valor = computed(() => formatearDinero(calcularValorImpuesto(this.impuesto().base, this.impuesto().tarifa)));
  protected readonly prefijo = computed(() => `retencion-${this.documento()}-impuesto-${this.impuesto().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const { impuestoCodigo, codigoPorcentaje, base } = this.impuesto();
    this.formulario.setValue({ tarifa: armarClaveTarifa(impuestoCodigo, codigoPorcentaje), base }, { emitEvent: false });
    this.formulario.valueChanges.pipe(takeUntilDestroyed(this.destruccion)).subscribe(() => {
      const { tarifa, base: nuevaBase } = this.formulario.getRawValue();
      this.fachada.cambiarImpuesto(this.documento(), { ...this.impuesto(), ...leerClaveTarifa(tarifa), base: nuevaBase });
    });
  }
}
