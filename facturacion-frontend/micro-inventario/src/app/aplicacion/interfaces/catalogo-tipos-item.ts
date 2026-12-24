import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de tipos de ítem de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoTiposItem {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
