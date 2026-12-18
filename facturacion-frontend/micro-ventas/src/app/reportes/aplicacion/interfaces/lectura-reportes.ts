import type { DefinicionReporte } from '../../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../../dominio/reporte/interfaces/filtros-reporte';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { FilaReporte } from '../tipos/fila-reporte';

/** Pide a la API una página de un reporte de la empresa activa (la del token: nunca se indica otro RUC). */
export interface LecturaReportes {
  listar(definicion: DefinicionReporte, filtros: FiltrosReporte, consulta: ConsultaPagina): Promise<Pagina<FilaReporte>>;
  /** El total que la API trae junto a la página (el valor del inventario en la valoración); null si el reporte no lo tiene. */
  obtenerTotal(definicion: DefinicionReporte, filtros: FiltrosReporte): Promise<number | null>;
}
