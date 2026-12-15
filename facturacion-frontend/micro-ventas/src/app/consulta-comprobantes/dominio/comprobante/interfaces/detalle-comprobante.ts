import type { ResumenComprobante } from './resumen-comprobante';
import type { LineaComprobante } from './linea-comprobante';
import type { PagoComprobante } from './pago-comprobante';
import type { CampoAdicional } from './campo-adicional';

export interface DetalleComprobante extends ResumenComprobante {
  readonly subtotalSinImpuestos: number;
  readonly totalDescuento: number;
  readonly compradorDireccion: string | null;
  readonly detalles: readonly LineaComprobante[];
  readonly pagos: readonly PagoComprobante[];
  readonly camposAdicionales: readonly CampoAdicional[];
}
