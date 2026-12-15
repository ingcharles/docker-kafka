import type { Comprador } from './comprador';
import type { LineaComprobante } from '../../linea/interfaces/linea-comprobante';
import type { PagoComprobante } from './pago-comprobante';
import type { CampoAdicional } from './campo-adicional';

export interface BorradorFactura {
  readonly comprador: Comprador;
  readonly lineas: readonly LineaComprobante[];
  readonly pagos: readonly PagoComprobante[];
  readonly adicionales: readonly CampoAdicional[];
}
