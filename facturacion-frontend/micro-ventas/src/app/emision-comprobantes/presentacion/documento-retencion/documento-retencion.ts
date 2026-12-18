import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, conFormato, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import { PATRON_NUMERO_DOCUMENTO } from '../../dominio/nota-credito/nota-credito';
import type { DocumentoSustento } from '../../dominio/retencion/interfaces/documento-sustento';
import { ImpuestoDelDocumento } from '../impuesto-documento/impuesto-documento';
import { LineaDeRetencion } from '../linea-retencion/linea-retencion';

const MENSAJE_NUMERO = 'El número es de la forma 001-001-000000123.';

// Un documento sustento (la factura o liquidación recibida) con sus impuestos y las retenciones que se le aplican.
@Component({
  selector: 'micro-emision-comprobantes-documento-retencion',
  imports: [Boton, CampoTexto, ImpuestoDelDocumento, LineaDeRetencion, ReactiveFormsModule, Selector],
  templateUrl: './documento-retencion.html',
})
export class DocumentoDeRetencion implements OnInit {
  protected readonly fachada = inject(FachadaRetencion);
  private readonly destruccion = inject(DestroyRef);
  readonly documento = input.required<DocumentoSustento>();
  readonly numero = input.required<number>();

  protected readonly formulario = new FormGroup({
    codigoSustento: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    tipoDocumento: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    numero: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_NUMERO_DOCUMENTO, MENSAJE_NUMERO)] }),
    fecha: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    totalSinImpuestos: new FormControl<number | null>(null, [obligatorio]),
    importeTotal: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly opcionesSustento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.sustentos().map((sustento) => ({ valor: sustento.codigo, texto: `${sustento.codigo} · ${sustento.descripcion}` })),
  );
  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tiposComprobante().map((tipo) => ({ valor: tipo.codigo, texto: tipo.descripcion })),
  );
  protected readonly prefijo = computed(() => `retencion-${this.documento().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de este documento se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const { codigoSustento, tipoDocumento, numero, fecha, totalSinImpuestos, importeTotal } = this.documento();
    this.formulario.setValue({ codigoSustento, tipoDocumento, numero, fecha, totalSinImpuestos, importeTotal }, { emitEvent: false });
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarDocumento({ clave: this.documento().clave, ...this.formulario.getRawValue() }));
  }
}
