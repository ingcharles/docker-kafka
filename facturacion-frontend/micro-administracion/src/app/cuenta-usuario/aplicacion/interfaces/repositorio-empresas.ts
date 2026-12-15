import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { EmpresaRol } from '../../dominio/cuenta/interfaces/empresa-rol';

/** Cada listado pide una página a la API: el servidor ordena, filtra y corta en la base de datos. */
export interface RepositorioEmpresas {
  listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRol>>;
  abandonar(ruc: string): Promise<void>;
}
