import type { Comprador } from '../../factura/interfaces/comprador';
import type { CampoAdicional } from '../../factura/interfaces/campo-adicional';
import type { LineaComprobante } from '../../linea/interfaces/linea-comprobante';
import type { DocumentoModificado } from './documento-modificado';

export interface BorradorNotaCredito {
  readonly comprador: Comprador;
  readonly documento: DocumentoModificado;
  readonly lineas: readonly LineaComprobante[];
  readonly adicionales: readonly CampoAdicional[];
}
