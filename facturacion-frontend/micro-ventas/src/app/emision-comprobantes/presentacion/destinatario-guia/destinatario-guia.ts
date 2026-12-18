import { Component, DestroyRef, type OnInit, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, conFormato, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaGuiaRemision } from '../../aplicacion/fachada-guia-remision/fachada-guia-remision';
import { PATRON_AUTORIZACION_SUSTENTO, PATRON_ESTABLECIMIENTO_DESTINO } from '../../dominio/guia-remision/guia-remision';
import type { DestinatarioGuia } from '../../dominio/guia-remision/interfaces/destinatario-guia';
import { PATRON_NUMERO_DOCUMENTO } from '../../dominio/nota-credito/nota-credito';
import { DetalleDeGuia } from '../detalle-guia/detalle-guia';

const MENSAJE_NUMERO = 'El número es de la forma 001-001-000000123.';
const MENSAJE_AUTORIZACION = 'La autorización tiene de 10 a 49 dígitos.';
const MENSAJE_ESTABLECIMIENTO = 'El establecimiento de destino tiene 3 dígitos.';

// Un destinatario de la guía: quién recibe, por qué, el comprobante que sustenta el traslado (opcional) y los bienes que se le llevan.
@Component({
  selector: 'micro-emision-comprobantes-destinatario-guia',
  imports: [Boton, CampoTexto, DetalleDeGuia, ReactiveFormsModule, Selector],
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
