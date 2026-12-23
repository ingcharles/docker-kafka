import type { EtapaXml } from '../../dominio/comprobante/tipos/etapa-xml';
import type { Archivo } from './archivo';

export interface DescargaComprobantes {
  descargarXml(id: string, etapa: EtapaXml): Promise<Archivo>;
  descargarRide(id: string): Promise<Archivo>;
  /** El ticket en texto plano, ajustado al papel de `anchoMm` (80 o 58). */
  descargarTicket(id: string, anchoMm: number): Promise<Archivo>;
}
