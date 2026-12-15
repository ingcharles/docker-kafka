import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import type { FiltrosCategorias } from '../../dominio/categoria/interfaces/filtros-categorias';

export interface LecturaCategorias {
  listar(consulta: ConsultaPagina, filtros: FiltrosCategorias): Promise<Pagina<Categoria>>;
}
