import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EmisionComprobante } from '../../aplicacion/interfaces/emision-comprobante';
import type { SolicitudFactura } from '../../aplicacion/interfaces/solicitud-factura';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import { armarAdicionales, armarDetalles, armarEmpresa, publicarComprobante, vacioANulo } from '../emision-comprobante-http/cuerpo-comprobante';

const RECURSO = 'liquidaciones-compra';

/** CrearLiquidacionCompraRequest: el cuerpo de una factura con el proveedor en lugar del comprador. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudFactura) {
  const proveedor = borrador.comprador;
  return {
    empresa: armarEmpresa(emisor, puntoVenta),
    proveedorTipoIdentificacion: proveedor.tipoIdentificacion,
    proveedorIdentificacion: proveedor.identificacion.trim(),
    proveedorRazonSocial: proveedor.razonSocial.trim(),
    proveedorDireccion: vacioANulo(proveedor.direccion),
    proveedorCorreo: vacioANulo(proveedor.correo),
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

// Estrategia de emisión de la liquidación de compra (comprobantes-service, POST /liquidaciones-compra).
@Injectable()
export class EmisionLiquidacionCompraHttp implements EmisionComprobante<SolicitudFactura> {
  private readonly http = inject(HttpClient);

  emitir(solicitud: SolicitudFactura, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    return publicarComprobante(this.http, RECURSO, armarCuerpo(solicitud), claveIdempotencia);
  }
}
