import type { FachadaListadoPaginado } from '../fachada-listado-paginado';

/** Lo que una tabla necesita de un listado paginado (sin depender del tipo de sus filtros). */
export type ListadoPaginado<T> = Pick<
  FachadaListadoPaginado<T, unknown>,
  | 'pagina'
  | 'items'
  | 'filasTotales'
  | 'resumen'
  | 'cargando'
  | 'error'
  | 'limite'
  | 'exportando'
  | 'avanceExportacion'
  | 'cambiarLimite'
  | 'ordenarPor'
  | 'sentidoDe'
  | 'siguiente'
  | 'anterior'
  | 'exportarCsv'
  | 'cancelarExportacion'
>;
