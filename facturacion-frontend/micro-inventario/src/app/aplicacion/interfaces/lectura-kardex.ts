import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FiltrosKardex } from '../../dominio/kardex/interfaces/filtros-kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';

export interface LecturaKardex {
  listar(itemId: string, consulta: ConsultaPagina, filtros: FiltrosKardex): Promise<Pagina<MovimientoKardex>>;
}
