import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudGuiaRemision } from '../../aplicacion/interfaces/solicitud-guia-remision';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { DestinatarioGuia } from '../../dominio/guia-remision/interfaces/destinatario-guia';
import { formatearFechaDocumento } from '../../dominio/nota-credito/nota-credito';
import { armarAdicionales, armarEmpresa, publicarComprobante, vacioANulo } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'guias-remision';

/** DestinatarioGuiaRemisionRequest: lo opcional vacío va como nulo y cada bien lleva solo código, descripción y cantidad. */
function armarDestinatario(destinatario: DestinatarioGuia) {
  return {
    identificacion: destinatario.identificacion.trim(),
    razonSocial: destinatario.razonSocial.trim(),
    direccion: destinatario.direccion.trim(),
    motivoTraslado: destinatario.motivoTraslado.trim(),
    correo: vacioANulo(destinatario.correo),
    docAduaneroUnico: vacioANulo(destinatario.documentoAduanero),
    codEstabDestino: vacioANulo(destinatario.codigoEstablecimientoDestino),
    ruta: vacioANulo(destinatario.ruta),
    codDocSustento: vacioANulo(destinatario.tipoDocumentoSustento),
    numDocSustento: vacioANulo(destinatario.numeroDocumentoSustento),
    numAutDocSustento: vacioANulo(destinatario.autorizacionDocumentoSustento),
    fechaEmisionDocSustento: vacioANulo(formatearFechaDocumento(destinatario.fechaDocumentoSustento)),
    detalles: destinatario.detalles.map((detalle) => ({
      codigoPrincipal: detalle.codigoPrincipal.trim(),
      descripcion: detalle.descripcion.trim(),
      cantidad: detalle.cantidad,
    })),
  };
}

/** CrearGuiaRemisionRequest. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudGuiaRemision) {
  const transporte = borrador.transporte;
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    dirPartida: transporte.direccionPartida.trim(),
    transportistaRazonSocial: transporte.razonSocial.trim(),
    transportistaTipoIdentificacion: transporte.tipoIdentificacion,
    transportistaRuc: transporte.identificacion.trim(),
    fechaIniTransporte: formatearFechaDocumento(transporte.fechaInicio),
    fechaFinTransporte: formatearFechaDocumento(transporte.fechaFin),
    placa: transporte.placa.trim(),
    destinatarios: borrador.destinatarios.map(armarDestinatario),
    campoAdicional: armarAdicionales(borrador.adicionales),
  };
}

// Estrategia de emisión de la guía de remisión (comprobantes-service, POST /guias-remision).
@Injectable()
export class EmisionGuiaRemisionHttp implements EmisionComprobante<SolicitudGuiaRemision> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudGuiaRemision, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
