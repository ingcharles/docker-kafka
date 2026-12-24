import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de agrupaciones de un reporte de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoAgrupaciones {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
