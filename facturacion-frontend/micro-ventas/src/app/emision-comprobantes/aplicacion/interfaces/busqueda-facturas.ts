import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';

/** Busca facturas autorizadas de la empresa (comprobantes-service). */
export interface BusquedaFacturas {
  buscar(texto: string): Promise<readonly FacturaEmitida[]>;
}
