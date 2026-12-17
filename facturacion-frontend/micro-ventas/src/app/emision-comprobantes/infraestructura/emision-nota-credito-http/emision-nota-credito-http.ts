import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudNotaCredito } from '../../aplicacion/interfaces/solicitud-nota-credito';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import { TIPO_DOCUMENTO_MODIFICADO, formatearFechaDocumento } from '../../dominio/nota-credito/nota-credito';
import { armarAdicionales, armarComprador, armarDetalles, armarEmpresa, publicarComprobante } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'notas-credito';

/** CrearNotaCreditoRequest: el mismo detalle que la factura, sin pagos, más el documento que corrige y el motivo. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudNotaCredito) {
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    ...armarComprador(borrador.comprador),
    docModificadoTipo: TIPO_DOCUMENTO_MODIFICADO,
    docModificadoNumero: borrador.documento.numero.trim(),
    docModificadoFecha: formatearFechaDocumento(borrador.documento.fecha),
    motivo: borrador.documento.motivo.trim(),
    detalles: armarDetalles(borrador.lineas),
    campoAdicional: armarAdicionales(borrador.adicionales),
  };
}

// Estrategia de emisión de la nota de crédito (comprobantes-service, POST /notas-credito).
@Injectable()
export class EmisionNotaCreditoHttp implements EmisionComprobante<SolicitudNotaCredito> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudNotaCredito, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
