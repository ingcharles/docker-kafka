import type { DefinicionReporte } from '../../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../../dominio/reporte/interfaces/filtros-reporte';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FilaReporte } from '../tipos/fila-reporte';

/** Pide a la API una página de un reporte de la empresa activa (la del token: nunca se indica otro RUC). */
export interface LecturaReportes {
  listar(definicion: DefinicionReporte, filtros: FiltrosReporte, consulta: ConsultaPagina): Promise<Pagina<FilaReporte>>;
}
