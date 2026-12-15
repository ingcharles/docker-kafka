import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FiltroPermisosDeRol } from '../../dominio/plataforma/interfaces/filtro-permisos-de-rol';
import type { PermisoDeRol } from '../../dominio/plataforma/interfaces/permiso-de-rol';
import type { Rol } from '../../dominio/plataforma/interfaces/rol';

/** Roles y los permisos que da cada uno. Cambiarlos lo permite la API solo a un super administrador. */
export interface RepositorioRoles {
  listarRoles(consulta: ConsultaPagina): Promise<Pagina<Rol>>;
  listarPermisosDeRol(rol: string, consulta: ConsultaPagina, filtros: FiltroPermisosDeRol): Promise<Pagina<PermisoDeRol>>;
  asignarPermiso(rol: string, permiso: string): Promise<void>;
  quitarPermiso(rol: string, permiso: string): Promise<void>;
}
