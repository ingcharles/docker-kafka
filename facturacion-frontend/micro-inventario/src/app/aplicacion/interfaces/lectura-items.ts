import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FiltrosItems } from '../../dominio/item/interfaces/filtros-items';
import type { Item } from '../../dominio/item/interfaces/item';

/** Ítems de la empresa activa (la del token). */
export interface LecturaItems {
  listar(consulta: ConsultaPagina, filtros: FiltrosItems): Promise<Pagina<Item>>;
}
