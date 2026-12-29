import type { EtapaXml } from '../../dominio/comprobante/tipos/etapa-xml';
import type { Archivo } from './archivo';
import type { ArchivoTicket } from './archivo-ticket';

export interface DescargaComprobantes {
  descargarXml(id: string, etapa: EtapaXml): Promise<Archivo>;
  descargarRide(id: string): Promise<Archivo>;
  /** El ticket en texto plano, ajustado al papel configurado en la empresa. */
  descargarTicket(id: string): Promise<ArchivoTicket>;
}
