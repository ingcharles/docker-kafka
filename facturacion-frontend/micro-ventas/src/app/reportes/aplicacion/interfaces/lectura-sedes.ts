import type { Establecimiento } from '../../dominio/sede/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/sede/interfaces/punto-emision';

/** Establecimientos y puntos de emisión activos de la empresa activa (firma-electronica-service). */
export interface LecturaSedes {
  listarEstablecimientos(): Promise<readonly Establecimiento[]>;
  listarPuntos(establecimientoId: string): Promise<readonly PuntoEmision[]>;
}
