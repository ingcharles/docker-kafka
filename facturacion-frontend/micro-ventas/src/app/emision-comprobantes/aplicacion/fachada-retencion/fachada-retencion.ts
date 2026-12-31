import { Injectable, computed, inject, signal } from '@angular/core';
import { buscarPredeterminado, obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorRetencion } from '../../dominio/retencion/interfaces/borrador-retencion';
import type { CodigoRetencion } from '../../dominio/retencion/interfaces/codigo-retencion';
import type { DatosDocumentoSustento } from '../../dominio/retencion/interfaces/datos-documento-sustento';
import type { DocumentoSustento } from '../../dominio/retencion/interfaces/documento-sustento';
import type { ImpuestoDocumento } from '../../dominio/retencion/interfaces/impuesto-documento';
import type { LineaRetencion } from '../../dominio/retencion/interfaces/linea-retencion';
import {
  LINEA_RETENCION_VACIA, ajustarImpuesto, ajustarLinea, armarPeriodoFiscal, calcularTotalRetenido, validarRetencion,
} from '../../dominio/retencion/retencion';
import { FachadaFactura } from '../fachada-factura/fachada-factura';
import { CATALOGOS_SRI, EMISION_RETENCION } from '../puertos';

export const AVISO_RETENCION_EMITIDA = 'Retención emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_RETENCION_REPETIDA = 'Esta retención ya se había emitido: no se creó otra.';

const DOCUMENTO_VACIO: Omit<DocumentoSustento, 'clave'> = {
  codigoSustento: '', tipoDocumento: '', numero: '', fecha: '', totalSinImpuestos: null, importeTotal: null, impuestos: [], retenciones: [],
};

// Caso de uso "emitir una retención": el sujeto retenido (el proveedor) ocupa el lugar del comprador y el detalle son documentos
// sustento con sus impuestos y retenciones. El valor retenido se calcula con el porcentaje del catálogo del SRI; la renta, que no tiene
// códigos cargados, lleva el porcentaje que escribe el usuario. Se emite por su propio puerto (EMISION_RETENCION).
@Injectable()
export class FachadaRetencion extends FachadaFactura {
  private readonly catalogosRetencion = inject(CATALOGOS_SRI);
  private readonly emisionRetencion = inject(EMISION_RETENCION);
  private siguienteClaveDocumento = 1;
  private siguienteClaveFila = 1;

  readonly periodoFiscal = signal(armarPeriodoFiscal(obtenerHoyEcuador()));
  readonly parteRelacionada = signal(false);
  readonly documentos = signal<readonly DocumentoSustento[]>([]);
  readonly impuestosRetenidos = signal<readonly OpcionCatalogo[]>([]);
  readonly codigosRetencion = signal<readonly CodigoRetencion[]>([]);
  readonly sustentos = signal<readonly OpcionCatalogo[]>([]);
  readonly tiposComprobante = signal<readonly OpcionCatalogo[]>([]);
  readonly totalRetenido = computed(() => calcularTotalRetenido(this.documentos()));

  protected override readonly avisoEmitido: string = AVISO_RETENCION_EMITIDA;
  protected override readonly avisoRepetido: string = AVISO_RETENCION_REPETIDA;

  override async cargar(): Promise<void> {
    await super.cargar();
    try {
      const [impuestos, codigos, sustentos, tipos] = await Promise.all([
        this.catalogosRetencion.listarImpuestosRetencion(),
        this.catalogosRetencion.listarCodigosRetencion(),
        this.catalogosRetencion.listarSustentos(),
        this.catalogosRetencion.listarTiposComprobante(),
      ]);
      this.impuestosRetenidos.set(impuestos);
      this.codigosRetencion.set(codigos);
      this.sustentos.set(sustentos);
      this.tiposComprobante.set(tipos);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  /** Códigos de retención vigentes de un impuesto; vacío cuando el catálogo no los trae (renta). */
  codigosDe(impuestoCodigo: string): readonly CodigoRetencion[] {
    return this.codigosRetencion().filter((fila) => fila.impuestoCodigo === impuestoCodigo);
  }

  cambiarPeriodo(periodo: string): void {
    this.periodoFiscal.set(periodo);
  }

  cambiarParteRelacionada(valor: boolean): void {
    this.parteRelacionada.set(valor);
  }

  agregarDocumento(): void {
    const codigoSustento = buscarPredeterminado(this.sustentos())?.codigo ?? DOCUMENTO_VACIO.codigoSustento;
    const tipoDocumento = buscarPredeterminado(this.tiposComprobante())?.codigo ?? DOCUMENTO_VACIO.tipoDocumento;
    this.documentos.update((documentos) => [...documentos, { ...DOCUMENTO_VACIO, codigoSustento, tipoDocumento, clave: this.siguienteClaveDocumento++ }]);
  }

  cambiarDocumento(datos: DatosDocumentoSustento): void {
    this.actualizarDocumento(datos.clave, (documento) => ({ ...documento, ...datos }));
  }

  quitarDocumento(clave: number): void {
    this.documentos.update((documentos) => documentos.filter((documento) => documento.clave !== clave));
  }

  agregarImpuesto(claveDocumento: number): void {
    const tarifa = buscarPredeterminado(this.tarifasIva());
    const impuesto: ImpuestoDocumento = ajustarImpuesto(
      { clave: this.siguienteClaveFila++, impuestoCodigo: tarifa?.impuestoCodigo ?? '', codigoPorcentaje: tarifa?.codigoPorcentaje ?? '', base: null, tarifa: null },
      this.tarifas(),
    );
    this.actualizarDocumento(claveDocumento, (documento) => ({ ...documento, impuestos: [...documento.impuestos, impuesto] }));
  }

  cambiarImpuesto(claveDocumento: number, impuesto: ImpuestoDocumento): void {
    const ajustado = ajustarImpuesto(impuesto, this.tarifas());
    this.actualizarDocumento(claveDocumento, (documento) => ({
      ...documento,
      impuestos: documento.impuestos.map((actual) => (actual.clave === ajustado.clave ? ajustado : actual)),
    }));
  }

  quitarImpuesto(claveDocumento: number, clave: number): void {
    this.actualizarDocumento(claveDocumento, (documento) => ({ ...documento, impuestos: documento.impuestos.filter((impuesto) => impuesto.clave !== clave) }));
  }

  agregarRetencion(claveDocumento: number): void {
    const vacia: LineaRetencion = { ...LINEA_RETENCION_VACIA, clave: this.siguienteClaveFila++ };
    const impuestoCodigo = buscarPredeterminado(this.impuestosRetenidos())?.codigo ?? vacia.impuestoCodigo;
    this.actualizarDocumento(claveDocumento, (documento) => ({
      ...documento,
      retenciones: [...documento.retenciones, this.ajustarConPredeterminado(vacia, { ...vacia, impuestoCodigo }, documento)],
    }));
  }

  cambiarRetencion(claveDocumento: number, linea: LineaRetencion): void {
    this.actualizarDocumento(claveDocumento, (documento) => ({
      ...documento,
      retenciones: documento.retenciones.map((actual) => (actual.clave === linea.clave ? this.ajustarConPredeterminado(actual, linea, documento) : actual)),
    }));
  }

  quitarRetencion(claveDocumento: number, clave: number): void {
    this.actualizarDocumento(claveDocumento, (documento) => ({ ...documento, retenciones: documento.retenciones.filter((linea) => linea.clave !== clave) }));
  }

  /** La retención tal como se enviaría. */
  armarBorradorRetencion(): BorradorRetencion {
    return {
      sujeto: this.comprador(),
      periodoFiscal: this.periodoFiscal(),
      parteRelacionada: this.parteRelacionada(),
      documentos: this.documentos(),
      adicionales: this.adicionales(),
    };
  }

  protected override armarErrores(): string[] {
    return validarRetencion(this.armarBorradorRetencion(), obtenerHoyEcuador(), this.codigosRetencion());
  }

  protected override enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emisionRetencion.emitir({ emisor, puntoVenta, borrador: this.armarBorradorRetencion() }, clave);
  }

  override nuevoComprobante(): void {
    super.nuevoComprobante();
    this.documentos.set([]);
    this.periodoFiscal.set(armarPeriodoFiscal(obtenerHoyEcuador()));
    this.parteRelacionada.set(false);
  }

  /** Al cambiar de impuesto, además queda elegido el código que el catálogo marca como predeterminado para ese impuesto. */
  private ajustarConPredeterminado(anterior: LineaRetencion, nueva: LineaRetencion, documento: DocumentoSustento): LineaRetencion {
    const ajustada = ajustarLinea(anterior, nueva, this.codigosRetencion(), documento);
    const codigo = buscarPredeterminado(this.codigosDe(ajustada.impuestoCodigo))?.codigo;
    if (ajustada.impuestoCodigo === anterior.impuestoCodigo || codigo === undefined) {
      return ajustada;
    }
    return ajustarLinea(ajustada, { ...ajustada, codigoRetencion: codigo }, this.codigosRetencion(), documento);
  }

  private actualizarDocumento(clave: number, cambiar: (documento: DocumentoSustento) => DocumentoSustento): void {
    this.documentos.update((documentos) => documentos.map((documento) => (documento.clave === clave ? cambiar(documento) : documento)));
  }
}
