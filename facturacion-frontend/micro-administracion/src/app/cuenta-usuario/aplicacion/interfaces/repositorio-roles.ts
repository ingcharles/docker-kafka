import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { RolAsignable } from '../../dominio/cuenta/interfaces/rol-asignable';

/** Roles que se pueden dar dentro de una empresa, con el nombre para mostrar. */
export interface RepositorioRoles {
  listarAsignables(consulta: ConsultaPagina): Promise<Pagina<RolAsignable>>;
}
