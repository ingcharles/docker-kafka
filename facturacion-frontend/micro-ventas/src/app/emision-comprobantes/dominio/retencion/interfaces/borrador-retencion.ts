import type { CampoAdicional } from '../../factura/interfaces/campo-adicional';
import type { Comprador } from '../../factura/interfaces/comprador';
import type { DocumentoSustento } from './documento-sustento';

/** La retención tal como se enviaría. El sujeto retenido (el proveedor) ocupa el lugar del comprador. */
export interface BorradorRetencion {
  readonly sujeto: Comprador;
  /** `mm/aaaa`. */
  readonly periodoFiscal: string;
  readonly parteRelacionada: boolean;
  readonly documentos: readonly DocumentoSustento[];
  readonly adicionales: readonly CampoAdicional[];
}
