import type { EstablecimientoEmpresa } from '../../dominio/accesos/interfaces/establecimiento-empresa';
import type { PuntoEmisionEmpresa } from '../../dominio/accesos/interfaces/punto-emision-empresa';

/** Establecimientos y puntos de emisión de la empresa activa, para elegir hasta dónde puede emitir un usuario (firma-electronica-service). */
export interface RepositorioSedes {
  listarEstablecimientos(): Promise<readonly EstablecimientoEmpresa[]>;
  listarPuntos(establecimientoId: string): Promise<readonly PuntoEmisionEmpresa[]>;
}
