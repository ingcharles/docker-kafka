import type { ImpuestoLinea } from '../../calculo/interfaces/impuesto-linea';
import type { CampoAdicional } from '../../factura/interfaces/campo-adicional';
import type { Comprador } from '../../factura/interfaces/comprador';
import type { DocumentoModificado } from '../../nota-credito/interfaces/documento-modificado';
import type { MotivoDebito } from './motivo-debito';

export interface BorradorNotaDebito {
  readonly comprador: Comprador;
  /** La factura que se recarga; su `motivo` no se usa (cada cobro lleva el suyo). */
  readonly documento: DocumentoModificado;
  readonly motivos: readonly MotivoDebito[];
  /** El IVA que se calcula sobre la suma de los motivos (un solo bloque de impuestos); null si aún no se elige. */
  readonly impuesto: ImpuestoLinea | null;
  readonly adicionales: readonly CampoAdicional[];
}
