import { Component, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { armarLeyendasEmisor } from '../../dominio/emisor/emisor';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';

// Emisor de cualquier comprobante: datos de la empresa y elección del establecimiento y del punto de emisión.
@Component({
  selector: 'micro-emision-comprobantes-emisor',
  imports: [ReactiveFormsModule, Selector],
  templateUrl: './emisor-comprobante.html',
})
export class EmisorComprobante {
  protected readonly fachada = inject(FachadaFactura);
  readonly empresa = input.required<EmpresaEmisora>();

  protected readonly establecimiento = new FormControl('', { nonNullable: true });
  protected readonly puntoEmision = new FormControl('', { nonNullable: true });
  protected readonly opcionesEstablecimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.establecimientos().map((opcion) => ({ valor: opcion.id, texto: `${opcion.codigo} · ${opcion.direccion}` })),
  );
  protected readonly opcionesPunto = computed<readonly OpcionSelector[]>(() =>
    this.fachada.puntos().map((opcion) => ({ valor: opcion.id, texto: opcion.descripcion ? `${opcion.codigo} · ${opcion.descripcion}` : opcion.codigo })),
  );
  protected readonly leyendas = computed(() => armarLeyendasEmisor(this.empresa(), this.fachada.leyendasRimpe()));

  constructor() {
    // La fachada manda: al cargar o al cambiar de establecimiento, los combos reflejan su elección sin volver a avisar el cambio.
    effect(() => this.establecimiento.setValue(this.fachada.establecimiento()?.id ?? '', { emitEvent: false }));
    effect(() => this.puntoEmision.setValue(this.fachada.puntoEmision()?.id ?? '', { emitEvent: false }));
    this.establecimiento.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => void this.fachada.elegirEstablecimiento(this.establecimiento.value));
    this.puntoEmision.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.fachada.elegirPunto(this.puntoEmision.value));
  }
}
