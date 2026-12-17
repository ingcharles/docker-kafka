import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudNotaDebito } from '../../aplicacion/interfaces/solicitud-nota-debito';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import { TIPO_DOCUMENTO_MODIFICADO, formatearFechaDocumento } from '../../dominio/nota-credito/nota-credito';
import { armarAdicionales, armarComprador, armarEmpresa, publicarComprobante } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'notas-debito';

/**
 * CrearNotaDebitoRequest: no lleva detalle de ítems sino motivos (razón y valor) y un solo bloque de impuestos que el servidor
 * calcula sobre la suma de los motivos. Sin pagos, la API asume una forma de pago «sin utilización del sistema financiero» por el total.
 */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudNotaDebito) {
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    ...armarComprador(borrador.comprador),
    docModificadoTipo: TIPO_DOCUMENTO_MODIFICADO,
    docModificadoNumero: borrador.documento.numero.trim(),
    docModificadoFecha: formatearFechaDocumento(borrador.documento.fecha),
    motivos: borrador.motivos.map((motivo) => ({ razon: motivo.razon.trim(), valor: motivo.valor })),
    impuestos: borrador.impuesto
      ? [{ codigo: borrador.impuesto.codigo, codigoPorcentaje: borrador.impuesto.codigoPorcentaje, tipoTarifa: borrador.impuesto.tipoTarifa }]
      : [],
    campoAdicional: armarAdicionales(borrador.adicionales),
  };
}

// Estrategia de emisión de la nota de débito (comprobantes-service, POST /notas-debito).
@Injectable()
export class EmisionNotaDebitoHttp implements EmisionComprobante<SolicitudNotaDebito> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudNotaDebito, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
