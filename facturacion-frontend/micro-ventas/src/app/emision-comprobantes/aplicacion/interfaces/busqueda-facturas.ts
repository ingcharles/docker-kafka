import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';
import type { LineaFacturada } from '../../dominio/factura-emitida/interfaces/linea-facturada';

/** Busca facturas autorizadas de la empresa (comprobantes-service). */
export interface BusquedaFacturas {
  buscar(texto: string): Promise<readonly FacturaEmitida[]>;
  /** Las líneas de una de esas facturas. */
  obtenerLineas(id: string): Promise<readonly LineaFacturada[]>;
}
