import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los nombres de los pasos de una saga y de sus estados, del catálogo de la base de datos. */
export interface CatalogosPasosSaga {
  listarPasos(): Promise<readonly ElementoCatalogo[]>;
  listarEstadosPaso(): Promise<readonly ElementoCatalogo[]>;
}
