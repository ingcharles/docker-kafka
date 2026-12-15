import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Permiso } from '../../dominio/accesos/interfaces/permiso';

/** Permisos del catálogo, para elegir uno al registrar una excepción. */
export interface RepositorioCatalogo {
  listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>>;
}
