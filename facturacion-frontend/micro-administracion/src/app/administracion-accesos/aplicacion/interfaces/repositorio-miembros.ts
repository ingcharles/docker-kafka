import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { AlcanceMiembro } from '../../dominio/accesos/interfaces/alcance-miembro';
import type { FiltroMiembros } from '../../dominio/accesos/interfaces/filtro-miembros';
import type { Miembro } from '../../dominio/accesos/interfaces/miembro';
import type { NuevoMiembro } from '../../dominio/accesos/interfaces/nuevo-miembro';

/** Cada listado pide una página a la API: el servidor ordena, filtra y corta en la base de datos. */
export interface RepositorioMiembros {
  listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>>;
  agregar(ruc: string, datos: NuevoMiembro): Promise<void>;
  /** La API reemplaza el rol y el alcance juntos (y revoca las api-keys): siempre se envían los dos. */
  cambiarAcceso(ruc: string, usuarioId: string, rol: string, alcance: AlcanceMiembro): Promise<void>;
  revocar(ruc: string, usuarioId: string): Promise<void>;
}
