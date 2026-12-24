import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import {
  AccionesFila, Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, Selector, type AccionTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import { PATRON_NUMERO_DOCUMENTO } from '../../dominio/nota-credito/nota-credito';
import type { DocumentoSustento } from '../../dominio/retencion/interfaces/documento-sustento';
import type { ImpuestoDocumento } from '../../dominio/retencion/interfaces/impuesto-documento';
import type { LineaRetencion } from '../../dominio/retencion/interfaces/linea-retencion';
import { armarClaveTarifa, calcularValorImpuesto, calcularValorRetenido } from '../../dominio/retencion/retencion';
import { EdicionFila } from '../edicion-fila/edicion-fila';
import { ImpuestoDelDocumento } from '../impuesto-documento/impuesto-documento';
import { LineaDeRetencion } from '../linea-retencion/linea-retencion';

const MENSAJE_NUMERO = 'El número es de la forma 001-001-000000123.';

// Un documento sustento (la factura o liquidación recibida) con sus impuestos y las retenciones que se le aplican.
@Component({
  selector: 'micro-emision-comprobantes-documento-retencion',
  imports: [AccionesFila, Boton, CampoTexto, DialogoFormulario, ImpuestoDelDocumento, LineaDeRetencion, ReactiveFormsModule, Selector],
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

  protected readonly dinero = formatearDinero;
  protected readonly edicionImpuesto = new EdicionFila();
  protected readonly edicionRetencion = new EdicionFila();
  protected readonly impuestoEnEdicion = computed(() => this.documento().impuestos.find((impuesto) => impuesto.clave === this.edicionImpuesto.clave()));
  protected readonly retencionEnEdicion = computed(() => this.documento().retenciones.find((linea) => linea.clave === this.edicionRetencion.clave()));
  protected readonly numeroImpuesto = computed(() => this.documento().impuestos.findIndex((impuesto) => impuesto.clave === this.edicionImpuesto.clave()) + 1);
  protected readonly numeroRetencion = computed(() => this.documento().retenciones.findIndex((linea) => linea.clave === this.edicionRetencion.clave()) + 1);
  protected readonly accionesImpuesto: readonly AccionTabla<ImpuestoDocumento>[] = [
    { etiqueta: 'Cambiar el impuesto', icono: 'editar', ejecutar: (impuesto) => this.abrirImpuesto(impuesto) },
    { etiqueta: 'Quitar el impuesto', icono: 'eliminar', ejecutar: (impuesto) => this.fachada.quitarImpuesto(this.documento().clave, impuesto.clave) },
  ];
  protected readonly accionesRetencion: readonly AccionTabla<LineaRetencion>[] = [
    { etiqueta: 'Cambiar la retención', icono: 'editar', ejecutar: (linea) => this.abrirRetencion(linea) },
    { etiqueta: 'Quitar la retención', icono: 'eliminar', ejecutar: (linea) => this.fachada.quitarRetencion(this.documento().clave, linea.clave) },
  ];

  protected describirTarifa(impuesto: ImpuestoDocumento): string {
    const clave = armarClaveTarifa(impuesto.impuestoCodigo, impuesto.codigoPorcentaje);
    return this.fachada.tarifas().find((tarifa) => armarClaveTarifa(tarifa.impuestoCodigo, tarifa.codigoPorcentaje) === clave)?.descripcion ?? '—';
  }

  protected valorImpuesto(impuesto: ImpuestoDocumento): string {
    return formatearDinero(calcularValorImpuesto(impuesto.base, impuesto.tarifa));
  }

  protected describirImpuestoRetenido(linea: LineaRetencion): string {
    return this.fachada.impuestosRetenidos().find((impuesto) => impuesto.codigo === linea.impuestoCodigo)?.descripcion ?? '—';
  }

  protected valorRetenido(linea: LineaRetencion): string {
    return formatearDinero(calcularValorRetenido(linea.base, linea.porcentaje));
  }

  protected abrirNuevoImpuesto(): void {
    const documento = this.documento().clave;
    this.fachada.agregarImpuesto(documento);
    const clave = this.buscarDocumento(documento)?.impuestos.at(-1)?.clave;
    if (clave !== undefined) {
      this.edicionImpuesto.abrirNueva(clave, () => this.fachada.quitarImpuesto(documento, clave));
    }
  }

  protected abrirNuevaRetencion(): void {
    const documento = this.documento().clave;
    this.fachada.agregarRetencion(documento);
    const clave = this.buscarDocumento(documento)?.retenciones.at(-1)?.clave;
    if (clave !== undefined) {
      this.edicionRetencion.abrirNueva(clave, () => this.fachada.quitarRetencion(documento, clave));
    }
  }

  private abrirImpuesto(impuesto: ImpuestoDocumento): void {
    const antes = this.documento();
    this.edicionImpuesto.abrirExistente(impuesto.clave, () => this.fachada.cambiarDocumento(antes));
  }

  private abrirRetencion(linea: LineaRetencion): void {
    const antes = this.documento();
    this.edicionRetencion.abrirExistente(linea.clave, () => this.fachada.cambiarDocumento(antes));
  }

  private buscarDocumento(clave: number) {
    return this.fachada.documentos().find((documento) => documento.clave === clave);
  }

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
