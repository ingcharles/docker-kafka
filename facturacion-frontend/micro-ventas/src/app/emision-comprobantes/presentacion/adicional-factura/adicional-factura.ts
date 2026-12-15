import { Component, DestroyRef, type OnInit, computed, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, Icono } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { CampoAdicional } from '../../dominio/factura/interfaces/campo-adicional';

// Un dato de "Información adicional" (sale en el XML y en el RIDE): vendedor, orden de compra, observaciones...
@Component({
  selector: 'micro-emision-comprobantes-adicional-factura',
  imports: [Boton, CampoTexto, Icono, ReactiveFormsModule],
  templateUrl: './adicional-factura.html',
})
export class AdicionalFactura implements OnInit {
  protected readonly fachada = inject(FachadaFactura);
  private readonly destruccion = inject(DestroyRef);
  readonly campo = input.required<CampoAdicional>();
  readonly numero = input.required<number>();

  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true }),
    valor: new FormControl('', { nonNullable: true }),
  });
  protected readonly prefijo = computed(() => `adicional-${this.campo().clave}`);

  ngOnInit(): void {
    const { nombre, valor } = this.campo();
    this.formulario.setValue({ nombre, valor });
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarAdicional({ clave: this.campo().clave, ...this.formulario.getRawValue() }));
  }
}
