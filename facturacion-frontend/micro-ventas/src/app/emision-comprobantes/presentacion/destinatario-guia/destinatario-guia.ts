import { BuscadorCliente, BuscadorFactura } from '../buscador/buscador';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import { CODIGO_FACTURA } from '../../dominio/factura-emitida/factura-emitida';
import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';
import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  AccionesFila, Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, Selector, type AccionTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaGuiaRemision } from '../../aplicacion/fachada-guia-remision/fachada-guia-remision';
import { PATRON_AUTORIZACION_SUSTENTO, PATRON_ESTABLECIMIENTO_DESTINO } from '../../dominio/guia-remision/guia-remision';
import type { DestinatarioGuia } from '../../dominio/guia-remision/interfaces/destinatario-guia';
import type { DetalleGuia } from '../../dominio/guia-remision/interfaces/detalle-guia';
import { PATRON_NUMERO_DOCUMENTO } from '../../dominio/nota-credito/nota-credito';
import { DetalleDeGuia } from '../detalle-guia/detalle-guia';
import { EdicionFila } from '../edicion-fila/edicion-fila';

const MENSAJE_NUMERO = 'El número es de la forma 001-001-000000123.';
const MENSAJE_AUTORIZACION = 'La autorización tiene de 10 a 49 dígitos.';
const MENSAJE_ESTABLECIMIENTO = 'El establecimiento de destino tiene 3 dígitos.';

// Un destinatario de la guía: quién recibe, por qué, el comprobante que sustenta el traslado (opcional) y los bienes que se le llevan.
@Component({
  selector: 'micro-emision-comprobantes-destinatario-guia',
  imports: [AccionesFila, Boton, BuscadorCliente, BuscadorFactura, CampoTexto, DetalleDeGuia, DialogoFormulario, ReactiveFormsModule, Selector],
  templateUrl: './destinatario-guia.html',
})
export class DestinatarioDeGuia implements OnInit {
  protected readonly fachada = inject(FachadaGuiaRemision);
  private readonly destruccion = inject(DestroyRef);
  readonly destinatario = input.required<DestinatarioGuia>();
  readonly numero = input.required<number>();

  protected readonly formulario = new FormGroup({
    identificacion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    razonSocial: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    direccion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    motivoTraslado: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    correo: new FormControl('', { nonNullable: true }),
    ruta: new FormControl('', { nonNullable: true }),
    codigoEstablecimientoDestino: new FormControl('', { nonNullable: true }),
    documentoAduanero: new FormControl('', { nonNullable: true }),
    tipoDocumentoSustento: new FormControl('', { nonNullable: true }),
    numeroDocumentoSustento: new FormControl('', { nonNullable: true }),
    autorizacionDocumentoSustento: new FormControl('', { nonNullable: true }),
    fechaDocumentoSustento: new FormControl('', { nonNullable: true }),
  });
  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tiposComprobante().map((tipo) => ({ valor: tipo.codigo, texto: tipo.descripcion })),
  );
  protected readonly prefijo = computed(() => `guia-${this.destinatario().clave}`);

  protected readonly edicion = new EdicionFila();
  protected readonly bienEnEdicion = computed(() => this.destinatario().detalles.find((detalle) => detalle.clave === this.edicion.clave()));
  protected readonly numeroEnEdicion = computed(() => this.destinatario().detalles.findIndex((detalle) => detalle.clave === this.edicion.clave()) + 1);
  protected readonly acciones: readonly AccionTabla<DetalleGuia>[] = [
    { etiqueta: 'Cambiar el bien', icono: 'editar', ejecutar: (detalle) => this.abrirEdicion(detalle) },
    { etiqueta: 'Quitar el bien', icono: 'eliminar', ejecutar: (detalle) => this.fachada.quitarDetalle(this.destinatario().clave, detalle.clave) },
  ];

  protected usarCliente(cliente: Cliente): void {
    this.formulario.patchValue({
      identificacion: cliente.identificacion, razonSocial: cliente.razonSocial, direccion: cliente.direccion ?? '', correo: cliente.correo ?? '',
    });
  }

  /** La factura llena el sustento y, si el destinatario está vacío, también quién recibe. */
  protected usarFactura(factura: FacturaEmitida): void {
    const actual = this.formulario.getRawValue();
    this.formulario.patchValue({
      identificacion: actual.identificacion || factura.identificacion,
      razonSocial: actual.razonSocial || factura.razonSocial,
      direccion: actual.direccion || factura.direccion,
      correo: actual.correo || factura.correo,
      tipoDocumentoSustento: CODIGO_FACTURA,
      numeroDocumentoSustento: factura.numero,
      autorizacionDocumentoSustento: factura.autorizacion,
      fechaDocumentoSustento: factura.fecha,
    });
    void this.fachada.copiarBienesDeFactura(this.destinatario().clave, factura.id);
  }

  protected abrirNuevoBien(): void {
    const destinatario = this.destinatario().clave;
    this.fachada.agregarDetalle(destinatario);
    const clave = this.fachada.destinatarios().find((actual) => actual.clave === destinatario)?.detalles.at(-1)?.clave;
    if (clave !== undefined) {
      this.edicion.abrirNueva(clave, () => this.fachada.quitarDetalle(destinatario, clave));
    }
  }

  private abrirEdicion(detalle: DetalleGuia): void {
    const antes = this.destinatario();
    this.edicion.abrirExistente(detalle.clave, () => this.fachada.cambiarDestinatario(antes));
  }

  constructor() {
    const { numeroDocumentoSustento, autorizacionDocumentoSustento, codigoEstablecimientoDestino } = this.formulario.controls;
    numeroDocumentoSustento.addValidators(conFormato(PATRON_NUMERO_DOCUMENTO, MENSAJE_NUMERO));
    autorizacionDocumentoSustento.addValidators(conFormato(PATRON_AUTORIZACION_SUSTENTO, MENSAJE_AUTORIZACION));
    codigoEstablecimientoDestino.addValidators(conFormato(PATRON_ESTABLECIMIENTO_DESTINO, MENSAJE_ESTABLECIMIENTO));
    // Al intentar emitir, los campos con error de este destinatario se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const destinatario = this.destinatario();
    this.formulario.setValue(
      {
        identificacion: destinatario.identificacion, razonSocial: destinatario.razonSocial, direccion: destinatario.direccion, motivoTraslado: destinatario.motivoTraslado,
        correo: destinatario.correo, ruta: destinatario.ruta, codigoEstablecimientoDestino: destinatario.codigoEstablecimientoDestino,
        documentoAduanero: destinatario.documentoAduanero, tipoDocumentoSustento: destinatario.tipoDocumentoSustento,
        numeroDocumentoSustento: destinatario.numeroDocumentoSustento, autorizacionDocumentoSustento: destinatario.autorizacionDocumentoSustento,
        fechaDocumentoSustento: destinatario.fechaDocumentoSustento,
      },
      { emitEvent: false },
    );
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarDestinatario({ clave: this.destinatario().clave, ...this.formulario.getRawValue() }));
  }
}
