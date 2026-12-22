import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FiltroSagas } from '../../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../../dominio/saga/interfaces/saga';

/** Consulta de las sagas de la empresa activa: el listado lo corta, ordena y filtra la API. */
export interface LecturaSagas {
  listar(consulta: ConsultaPagina, filtros: FiltroSagas): Promise<Pagina<Saga>>;
  obtener(comprobanteId: string): Promise<Saga>;
}
