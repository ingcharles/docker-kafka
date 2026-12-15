import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { Establecimiento } from '../../dominio/emisor/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/emisor/interfaces/punto-emision';

/** Empresa activa y sus puntos de venta activos (firma-electronica-service). */
export interface LecturaEmisor {
  obtenerEmpresa(): Promise<EmpresaEmisora | null>;
  listarEstablecimientos(empresaId: string): Promise<readonly Establecimiento[]>;
  listarPuntos(empresaId: string, establecimientoId: string): Promise<readonly PuntoEmision[]>;
}
