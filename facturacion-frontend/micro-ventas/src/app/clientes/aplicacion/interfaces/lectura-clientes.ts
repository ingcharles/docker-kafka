import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import type { FiltrosClientes } from '../../dominio/cliente/interfaces/filtros-clientes';

/** Clientes de la empresa activa (la del token). */
export interface LecturaClientes {
  listar(consulta: ConsultaPagina, filtros: FiltrosClientes): Promise<Pagina<Cliente>>;
}
