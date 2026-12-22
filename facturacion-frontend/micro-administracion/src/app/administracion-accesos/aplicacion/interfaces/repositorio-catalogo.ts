import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Permiso } from '../../dominio/accesos/interfaces/permiso';
import type { RolAsignable } from '../../dominio/accesos/interfaces/rol-asignable';

/** Catálogos de identidad: permisos (para elegir uno al registrar una excepción) y roles que se pueden dar en una empresa. */
export interface RepositorioCatalogo {
  listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>>;
  listarRolesAsignables(consulta: ConsultaPagina): Promise<Pagina<RolAsignable>>;
}
