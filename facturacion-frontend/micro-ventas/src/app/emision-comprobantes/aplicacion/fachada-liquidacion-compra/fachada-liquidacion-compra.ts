import { Injectable, inject } from '@angular/core';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import { validarLiquidacionCompra } from '../../dominio/liquidacion-compra/liquidacion-compra';
import { FachadaFactura } from '../fachada-factura/fachada-factura';
import { EMISION_LIQUIDACION_COMPRA } from '../puertos';

export const AVISO_LIQUIDACION_EMITIDA = 'Liquidación de compra emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_LIQUIDACION_REPETIDA = 'Esta liquidación de compra ya se había emitido: no se creó otra.';

// Caso de uso "emitir una liquidación de compra": el mismo estado que la factura (el proveedor ocupa el lugar del comprador),
// con la regla de que el proveedor esté identificado y su propia estrategia de emisión (puerto EMISION_LIQUIDACION_COMPRA).
@Injectable()
export class FachadaLiquidacionCompra extends FachadaFactura {
  private readonly emisionLiquidacion = inject(EMISION_LIQUIDACION_COMPRA);

  protected override readonly avisoEmitido: string = AVISO_LIQUIDACION_EMITIDA;
  protected override readonly avisoRepetido: string = AVISO_LIQUIDACION_REPETIDA;

  protected override armarErrores(): string[] {
    return validarLiquidacionCompra(this.armarBorrador());
  }

  protected override enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emisionLiquidacion.emitir({ emisor, puntoVenta, borrador: this.armarBorrador() }, clave);
  }
}
