import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudRetencion } from '../../aplicacion/interfaces/solicitud-retencion';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import { formatearFechaDocumento } from '../../dominio/nota-credito/nota-credito';
import type { DocumentoSustento } from '../../dominio/retencion/interfaces/documento-sustento';
import { calcularValorImpuesto, calcularValorRetenido } from '../../dominio/retencion/retencion';
import { armarAdicionales, armarEmpresa, publicarComprobante, vacioANulo } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'retenciones';
/** DocumentoSustentoRequest.pagoLocExt: 01 = pago local. */
const PAGO_LOCAL = '01';
const PARTE_RELACIONADA = 'SI';
const NO_PARTE_RELACIONADA = 'NO';
const SEPARADOR_NUMERO = /-/g;

/** El servidor pide el número del documento de 15 dígitos, sin guiones. */
function limpiarNumero(numero: string): string {
  return numero.trim().replace(SEPARADOR_NUMERO, '');
}

/** DocumentoSustentoRequest: el documento con sus impuestos y retenciones; el valor de cada uno se calcula como lo exige el servidor. */
function armarDocumento(documento: DocumentoSustento) {
  return {
    codSustento: documento.codigoSustento,
    docSustentoCodigo: documento.tipoDocumento,
    docSustentoNumero: limpiarNumero(documento.numero),
    docSustentoFecha: formatearFechaDocumento(documento.fecha),
    pagoLocExt: PAGO_LOCAL,
    totalSinImpuestos: documento.totalSinImpuestos,
    importeTotal: documento.importeTotal,
    impuestos: documento.impuestos.map((impuesto) => ({
      codigo: impuesto.impuestoCodigo,
      codigoPorcentaje: impuesto.codigoPorcentaje,
      baseImponible: impuesto.base,
      tarifa: impuesto.tarifa,
      valor: calcularValorImpuesto(impuesto.base, impuesto.tarifa),
    })),
    retenciones: documento.retenciones.map((linea) => ({
      codigo: linea.impuestoCodigo,
      codigoRetencion: linea.codigoRetencion.trim(),
      baseImponible: linea.base,
      porcentajeRetener: linea.porcentaje,
      valorRetenido: calcularValorRetenido(linea.base, linea.porcentaje),
    })),
  };
}

/** CrearRetencionRequest. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudRetencion) {
  const sujeto = borrador.sujeto;
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    sujetoRetenidoTipoIdentificacion: sujeto.tipoIdentificacion,
    sujetoRetenidoIdentificacion: sujeto.identificacion.trim(),
    sujetoRetenidoRazonSocial: sujeto.razonSocial.trim(),
    sujetoRetenidoCorreo: vacioANulo(sujeto.correo),
    periodoFiscal: borrador.periodoFiscal.trim(),
    parteRelacionada: borrador.parteRelacionada ? PARTE_RELACIONADA : NO_PARTE_RELACIONADA,
    documentosSustento: borrador.documentos.map(armarDocumento),
    campoAdicional: armarAdicionales(borrador.adicionales),
  };
}

// Estrategia de emisión de la retención (comprobantes-service, POST /retenciones).
@Injectable()
export class EmisionRetencionHttp implements EmisionComprobante<SolicitudRetencion> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudRetencion, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
