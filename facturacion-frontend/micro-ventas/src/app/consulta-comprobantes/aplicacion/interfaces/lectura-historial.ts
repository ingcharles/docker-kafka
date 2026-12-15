import type { Historial } from '../../dominio/historial/interfaces/historial';

/** Saga, envío al SRI y correo de un comprobante; lo que un servicio aún no tiene llega como null. */
export interface LecturaHistorial {
  obtener(comprobanteId: string): Promise<Historial>;
}
