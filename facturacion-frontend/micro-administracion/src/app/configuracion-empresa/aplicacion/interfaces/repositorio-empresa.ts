import type { ColoresEmpresa } from '../../dominio/empresa/interfaces/colores-empresa';
import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';

/** Datos de la empresa activa: la que el shell eligió y con cuyo token se opera. */
export interface RepositorioEmpresa {
  obtenerActiva(): Promise<Empresa | null>;
  actualizar(id: string, datos: DatosEmpresa): Promise<void>;
  /** Color del RIDE y de la interfaz y ancho del ticket; vacíos si no se configuraron. */
  obtenerColores(id: string): Promise<ColoresEmpresa>;
  guardarColorRide(id: string, color: string): Promise<void>;
  guardarColorInterfaz(id: string, codigo: string): Promise<void>;
  guardarAnchoTicket(id: string, milimetros: string): Promise<void>;
}
