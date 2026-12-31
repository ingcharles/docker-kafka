import { Component, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CampoTexto, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaGuiaRemision } from '../../aplicacion/fachada-guia-remision/fachada-guia-remision';
import { PLACA_SIN_VEHICULO } from '../../dominio/guia-remision/guia-remision';

// El transporte de la guía: quién lleva los bienes, en qué vehículo, desde dónde y entre qué fechas. El traslado empieza hoy: esa
// fecha es la de emisión de la guía y no se edita.
@Component({
  selector: 'micro-emision-comprobantes-datos-transporte',
  imports: [CampoTexto, ReactiveFormsModule, Selector],
  templateUrl: './datos-transporte.html',
})
export class DatosTransporte {
  protected readonly fachada = inject(FachadaGuiaRemision);
  protected readonly marcadorPlaca = PLACA_SIN_VEHICULO;

  protected readonly formulario = new FormGroup({
    razonSocial: new FormControl(this.fachada.transporte().razonSocial, { nonNullable: true, validators: [obligatorio] }),
    tipoIdentificacion: new FormControl(this.fachada.transporte().tipoIdentificacion, { nonNullable: true, validators: [obligatorio] }),
    identificacion: new FormControl(this.fachada.transporte().identificacion, { nonNullable: true, validators: [obligatorio] }),
    placa: new FormControl(this.fachada.transporte().placa, { nonNullable: true, validators: [obligatorio] }),
    direccionPartida: new FormControl(this.fachada.transporte().direccionPartida, { nonNullable: true, validators: [obligatorio] }),
    fechaInicio: new FormControl({ value: this.fachada.transporte().fechaInicio, disabled: true }, { nonNullable: true }),
    fechaFin: new FormControl(this.fachada.transporte().fechaFin, { nonNullable: true, validators: [obligatorio] }),
  });
  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tiposIdentificacion().map((tipo) => ({ valor: tipo.codigo, texto: tipo.descripcion })),
  );

  constructor() {
    // Al intentar emitir, los campos con error se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
    // El tipo predeterminado llega con los catálogos, cuando este formulario ya puede estar en pantalla.
    effect(() => {
      const { tipoIdentificacion } = this.fachada.transporte();
      const control = this.formulario.controls.tipoIdentificacion;
      if (control.value !== tipoIdentificacion) {
        control.setValue(tipoIdentificacion, { emitEvent: false });
      }
    });
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.fachada.cambiarTransporte(this.formulario.getRawValue()));
  }
}
