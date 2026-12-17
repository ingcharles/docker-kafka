import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudFactura } from '../../aplicacion/interfaces/solicitud-factura';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import { armarAdicionales, armarComprador, armarDetalles, armarEmpresa, publicarComprobante, vacioANulo } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'facturas';

/** CrearFacturaRequest. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudFactura) {
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    ...armarComprador(borrador.comprador),
    detalles: armarDetalles(borrador.lineas),
    pagos: borrador.pagos.map((pago) => ({
      formaPago: pago.formaPago,
      total: pago.total,
      plazo: vacioANulo(pago.plazo),
      unidadTiempo: vacioANulo(pago.unidadTiempo),
    })),
    campoAdicional: armarAdicionales(borrador.adicionales),
  };
}

// Estrategia de emisión de la factura (comprobantes-service, POST /facturas).
@Injectable()
export class EmisionFacturaHttp implements EmisionComprobante<SolicitudFactura> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudFactura, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
