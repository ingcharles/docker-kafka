import type { CampoAdicional } from '../../factura/interfaces/campo-adicional';
import type { DestinatarioGuia } from './destinatario-guia';
import type { TransporteGuia } from './transporte-guia';

/** La guía de remisión tal como se enviaría: no lleva comprador ni valores, solo el traslado. */
export interface BorradorGuiaRemision {
  readonly transporte: TransporteGuia;
  readonly destinatarios: readonly DestinatarioGuia[];
  readonly adicionales: readonly CampoAdicional[];
}
