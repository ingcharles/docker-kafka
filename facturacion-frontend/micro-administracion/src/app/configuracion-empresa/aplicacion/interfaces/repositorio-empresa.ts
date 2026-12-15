import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';

/** Datos de la empresa activa: la que el shell eligió y con cuyo token se opera. */
export interface RepositorioEmpresa {
  obtenerActiva(): Promise<Empresa | null>;
  actualizar(id: string, datos: DatosEmpresa): Promise<void>;
  /** Color de marca del RIDE (`#rrggbb`); vacío si no se configuró. */
  obtenerColor(id: string): Promise<string>;
  guardarColor(id: string, color: string): Promise<void>;
}
