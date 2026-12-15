import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { ExistenciaBodega } from '../../dominio/bodega/interfaces/existencia-bodega';
import type { FiltrosBodegas } from '../../dominio/bodega/interfaces/filtros-bodegas';

export interface LecturaBodegas {
  listar(consulta: ConsultaPagina, filtros: FiltrosBodegas): Promise<Pagina<Bodega>>;
  /** Lo que un ítem tiene en cada bodega de la empresa. */
  listarExistencias(itemId: string): Promise<readonly ExistenciaBodega[]>;
}
